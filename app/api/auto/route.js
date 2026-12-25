'use strict';

const express = require('express');
const auth = require('../../../lib/auth');
const { friendlyFirebaseError } = require('../../../lib/errors');
const { incrementStats, getStats } = require('../../../lib/stats');
const fetch = require('node-fetch');

const router = express.Router();

const TMAIL = 'https://emailqu.com';

// ============ HELPERS ============
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function safeJson(res, label) {
  const text = await res.text();
  if (!text) throw new Error(`${label}: HTTP ${res.status}, body kosong`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label}: HTTP ${res.status}, bukan JSON: ${text.slice(0, 200)}`);
  }
}

// Ekstrak magic link / oobCode dari teks apapun (body email, JSON response, dll)
function findMagicLink(text) {
  const s = String(text || '');
  if (!s) return null;

  // Decode quoted-printable & HTML entity dulu
  let d = s.replace(/=\r?\n/g, '').replace(/=3D/gi, '=').replace(/&amp;/g, '&');

  // Prioritas 1: full Firebase action URL
  const url = d.match(/https?:\/\/[^\s"'<>\\]*(?:firebaseapp|alight|auth\/action|verify)[^\s"'<>\\]*/i);
  if (url) return url[0].replace(/[.,;)\]]+$/, '');

  // Prioritas 2: oobCode mentah
  const code = d.match(/oobCode(?:%3D|=)([A-Za-z0-9_-]{10,})/i);
  if (code) return code[1];

  return null;
}

// ============ EMAILQU: BUAT EMAIL SEMENTARA ============
async function createMailAccount() {
  // 1. Ambil domain random
  const dr = await fetch(`${TMAIL}/api/domains/random`, {
    headers: { Accept: 'application/json' }
  });
  if (!dr.ok) {
    const t = await dr.text().catch(() => '');
    throw new Error(`emailqu /api/domains/random gagal: HTTP ${dr.status}, ${t.slice(0, 200)}`);
  }
  const dj = await safeJson(dr, 'emailqu /api/domains/random');
  const domains = ((dj && dj.domains) || []).filter((x) => x && x.domain && !x.is_hidden);
  if (!domains.length) throw new Error('emailqu: tidak ada domain tersedia');
  const domain = domains[Math.floor(Math.random() * domains.length)].domain;

  // 2. Ambil username random
  const ur = await fetch(`${TMAIL}/api/random-username`, {
    headers: { Accept: 'application/json' }
  });
  if (!ur.ok) {
    const t = await ur.text().catch(() => '');
    throw new Error(`emailqu /api/random-username gagal: HTTP ${ur.status}, ${t.slice(0, 200)}`);
  }
  const ud = await safeJson(ur, 'emailqu /api/random-username');
  if (!ud || !ud.username) throw new Error('emailqu: tidak dapat username');

  const address = `${String(ud.username).toLowerCase()}@${domain}`;
  return { address };
}

// ============ EMAILQU: POLLING INBOX ============
async function pollMailInbox(email, timeoutMs = 90000, intervalMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(
        `${TMAIL}/api/public/emails/${encodeURIComponent(email)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (r.ok) {
        const data = await r.json();
        const list = (data && data.emails) || [];
        for (const m of list) {
          const blob = [m.body_text, m.body_html, m.subject, m.from]
            .filter(Boolean)
            .join('\n');
          const link = findMagicLink(blob);
          if (link) return { ok: true, link };
        }
      }
    } catch {}
    await sleep(intervalMs);
  }
  return {
    ok: false,
    why: `inbox timeout — email tidak ditemukan dalam ${Math.round(timeoutMs / 1000)} detik`
  };
}

// ============ ROUTE: POST /api/auto ============
router.post('/', async (req, res) => {
  const log = [];
  const push = (step, msg) => log.push({ step, message: msg, at: new Date().toISOString() });

  try {
    push('init', 'membuat email sementara...');
    const { address: email } = await createMailAccount();
    push('email', `email dibuat: ${email}`);

    push('link', 'mengirim magic link...');
    const lr = await auth.link(email);
    if (!lr.ok) {
      push('error', `link gagal: ${friendlyFirebaseError(lr.why)}`);
      return res.json({ success: false, message: friendlyFirebaseError(lr.why), log });
    }
    push('link', 'link terkirim, menunggu inbox...');

    // Coba ekstrak link dari response dulu (kalau auth.link return link langsung)
    let authLink = findMagicLink(JSON.stringify(lr || {}));

    if (!authLink) {
      push('poll', 'menunggu email masuk (~30-60 detik)...');
      const inbox = await pollMailInbox(email, 90000, 5000);
      if (!inbox.ok) {
        push('error', inbox.why);
        return res.json({ success: false, message: inbox.why, log });
      }
      push('poll', 'email diterima, mengekstrak link...');
      authLink = inbox.link;
    } else {
      push('link', 'link ditemukan langsung di response');
    }

    push('extract', `link ditemukan: ${String(authLink).slice(0, 40)}...`);

    push('verify', 'memverifikasi link...');
    const v = await auth.auth(email, authLink);
    if (!v.ok) {
      push('error', `verifikasi gagal: ${friendlyFirebaseError(v.why)}`);
      return res.json({ success: false, message: friendlyFirebaseError(v.why), log });
    }
    push('verify', 'verifikasi berhasil');

    push('premium', 'mengaktifkan premium...');
    const premium = await auth.pro(v.id);
    const stats = premium.ok ? incrementStats() : getStats();

    const now = new Date();
    const until = new Date(now);
    until.setFullYear(until.getFullYear() + 1);

    if (premium.ok) {
      push('done', 'premium aktif!');
    } else {
      push('warn', `login berhasil, premium error: ${premium.why}`);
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
        validUntil: until.toLocaleDateString('id-ID', {
          year: 'numeric', month: 'long', day: 'numeric'
        }),
        idToken: v.id,
        refreshToken: v.ref,
        isNewUser: v.baru,
        premiumError: premium.ok ? null : premium.why
      },
      log
    });
  } catch (e) {
    push('error', e.message);
    return res.status(500).json({ success: false, message: e.message, log });
  }
});

module.exports = router;
