const express = require('express')
const auth = require('../../../lib/auth')
const { friendlyFirebaseError } = require('../../../lib/errors')
const { incrementStats, getStats } = require('../../../lib/stats')
const fetch = require('node-fetch')
const crypto = require('crypto')

const router = express.Router()

// Ganti ke mail.gw, API kompatibel dengan mail.tm
const MAIL_BASE = 'https://api.mail.gw'

// Helper: parse JSON dengan aman, berikan pesan error yang jelas
async function safeJson(res, label) {
  const text = await res.text()
  if (!text) {
    throw new Error(`${label}: HTTP ${res.status}, body kosong`)
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${label}: HTTP ${res.status}, bukan JSON: ${text.slice(0, 200)}`)
  }
}

// Buat akun email sementara mail.gw
async function createMailAccount() {
  const domainRes = await fetch(`${MAIL_BASE}/domains`)
  if (!domainRes.ok) {
    const text = await domainRes.text().catch(() => '')
    throw new Error(`mail.gw /domains gagal: HTTP ${domainRes.status}, ${text.slice(0, 200)}`)
  }
  const domainData = await safeJson(domainRes, 'mail.gw /domains')
  const domains = domainData['hydra:member'] || []
  if (!domains.length) throw new Error('mail.gw: tidak ada domain tersedia')

  const domain = domains[0].domain
  const username = 'neo' + crypto.randomBytes(5).toString('hex')
  const address = `${username}@${domain}`
  const password = crypto.randomBytes(12).toString('base64url') + 'X1!'

  const createRes = await fetch(`${MAIL_BASE}/accounts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address, password })
  })
  if (!createRes.ok) {
    const text = await createRes.text().catch(() => '')
    throw new Error(`mail.gw create gagal: HTTP ${createRes.status}, ${text.slice(0, 200)}`)
  }

  // Dapatkan token
  const tokenRes = await fetch(`${MAIL_BASE}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address, password })
  })
  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => '')
    throw new Error(`mail.gw token gagal: HTTP ${tokenRes.status}, ${text.slice(0, 200)}`)
  }
  const tokenData = await safeJson(tokenRes, 'mail.gw /token')
  if (!tokenData.token) throw new Error('mail.gw: gagal mendapatkan token')

  return { address, token: tokenData.token }
}

// Polling inbox mail.gw
async function pollMailInbox(token, timeoutMs = 90000, intervalMs = 4000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${MAIL_BASE}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (r.ok) {
        const d = await r.json()
        const msgs = d['hydra:member'] || []
        if (msgs.length > 0) {
          return { ok: true, messageId: msgs[0].id }
        }
      }
    } catch {}
    await new Promise(res => setTimeout(res, intervalMs))
  }
  return { ok: false, why: 'inbox timeout — email tidak ditemukan dalam 90 detik' }
}

// Ambil konten mentah email, ekstrak oobCode
async function extractAuthUrl(token, messageId) {
  const r = await fetch(`${MAIL_BASE}/messages/${messageId}/download`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!r.ok) {
    throw new Error(`mail.gw download gagal: HTTP ${r.status}`)
  }
  const raw = await r.text()

  let joined = raw.replace(/=\r?\n/g, '')
  joined = joined.replace(/=3D/g, '=')

  const codeMatch = joined.match(/oobCode(?:%3D|=)([a-zA-Z0-9_-]+)/i)
  if (codeMatch) return codeMatch[1]

  throw new Error('link verifikasi tidak ditemukan di email')
}

// POST /api/auto — Otomasi penuh sekali klik
router.post('/', async (req, res) => {
  const log = []
  const push = (step, msg) => log.push({ step, message: msg, at: new Date().toISOString() })

  try {
    push('init', 'membuat email sementara...')
    const { address: email, token: mailToken } = await createMailAccount()
    push('email', `email dibuat: ${email}`)

    push('link', 'mengirim magic link...')
    const lr = await auth.link(email)
    if (!lr.ok) {
      push('error', `link gagal: ${friendlyFirebaseError(lr.why)}`)
      return res.json({ success: false, message: friendlyFirebaseError(lr.why), log })
    }
    push('link', 'link terkirim, menunggu inbox...')

    push('poll', 'menunggu email masuk (~30-60 detik)...')
    const inbox = await pollMailInbox(mailToken, 50000, 3000)
    if (!inbox.ok) {
      push('error', inbox.why)
      return res.json({ success: false, message: inbox.why, log })
    }
    push('poll', 'email diterima, mengekstrak link...')

    const authLink = await extractAuthUrl(mailToken, inbox.messageId)
    push('extract', `link ditemukan: ${authLink.slice(0, 40)}...`)

    push('verify', 'memverifikasi link...')
    const v = await auth.auth(email, authLink)
    if (!v.ok) {
      push('error', `verifikasi gagal: ${friendlyFirebaseError(v.why)}`)
      return res.json({ success: false, message: friendlyFirebaseError(v.why), log })
    }
    push('verify', 'verifikasi berhasil')

    push('premium', 'mengaktifkan premium...')
    const premium = await auth.pro(v.id)
    const stats = premium.ok ? incrementStats() : getStats()

    const now = new Date()
    const until = new Date(now)
    until.setFullYear(until.getFullYear() + 1)

    if (premium.ok) {
      push('done', 'premium aktif!')
    } else {
      push('warn', `login berhasil, premium error: ${premium.why}`)
    }

    return res.json({
      success: premium.ok,
      message: premium.ok
        ? `premium aktif untuk ${email}`
        : `login berhasil, tapi aktivasi premium gagal: ${premium.why}`,
      data: {
        stats,
        email,
        uid: v.uid,
        orderId: premium.order || null,
        status: premium.ok ? 'ACTIVE' : 'INACTIVE',
        membershipStatus: premium.ok ? 'PREMIUM_ACTIVE' : 'LOGIN_ONLY',
        planName: 'Alight Motion Pro / Member',
        subscriptionType: 'Yearly VIP License',
        activatedAt: now.toISOString(),
        validUntil: until.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
        idToken: v.id,
        refreshToken: v.ref,
        isNewUser: v.baru,
        premiumError: premium.ok ? null : premium.why
      },
      log
    })
  } catch (e) {
    push('error', e.message)
    return res.status(500).json({ success: false, message: e.message, log })
  }
})

module.exports = router
