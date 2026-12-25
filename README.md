🎬 AM-Reverse

<div align="center">

⚡ Automated Activation Service for Alight Motion Premium

Magic links · Disposable emails · One-click automation

https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge
https://img.shields.io/badge/Vercel-Ready-black?style=for-the-badge&logo=vercel&logoColor=white
https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white
https://img.shields.io/badge/PRs-Welcome-brightgreen.svg?style=for-the-badge
https://img.shields.io/badge/Maintained-Yes-success?style=for-the-badge
https://img.shields.io/badge/Made%20with-❤️-red?style=for-the-badge

</div>

---

<div align="center">

📑 Table of Contents

Overview · Features · How It Works · API Docs · Deployment · Project Structure · Configuration · Troubleshooting · Contributing · License

</div>

---

📖 Overview

AM-Reverse is a fully automated activation service for Alight Motion Premium that leverages magic link authentication to deliver a seamless, one-click experience.

Instead of manually creating accounts, checking inboxes, and verifying links — AM-Reverse handles the entire pipeline for you. It exposes a clean REST API and a modern web interface so you can activate premium in seconds, not minutes.

🎯 What It Does

· 📧 Generates disposable email addresses on demand
· 📨 Sends Alight Motion magic links to those addresses
· 🔍 Polls the inbox automatically until the link arrives
· ✅ Verifies the magic link and extracts auth tokens
· ⚡ Activates premium and returns full account details

💡 Why AM-Reverse?

✅ Benefit
🚀 Zero configuration — works out of the box
⚡ One-click automation — no manual steps needed
🔌 Full REST API — integrate into any workflow
🌐 Web interface — use it from any browser
☁️ Vercel-ready — deploy globally in seconds
📊 Live statistics — track every activation

---

✨ Features

<div align="center">

⚡ Auto Mode 🛠️ Manual Mode 🔌 REST API
One-click full automation Step-by-step control Clean endpoints
📬 Temp Mail ⏱️ Smart Polling 📊 Stats
Integrated provider 90s timeout + retry Real-time metrics
🚀 Vercel Ready 🌐 Web UI 🔐 Auth Tokens
Deploy in seconds Built-in interface Full JWT support

</div>

⚡ One-Click Auto Premium

The flagship feature. Generate temp email → send link → poll inbox → verify → activate. All in one request. No API keys, no setup, just click.

🛠️ Manual Mode

For users who want full control. Each stage of the pipeline is exposed as a separate endpoint so you can inspect, retry, or customize every step.

🔌 Full REST API

Every operation is available via a clean, well-documented JSON API. Perfect for integration into bots, dashboards, or automation scripts.

📬 Temp Mail Integration

Powered by tempmail.yandez.my.id — a reliable disposable email provider with fast inbox delivery and no signup required.

⏱️ Smart Polling

Automatic inbox polling with configurable timeout (default 90 seconds), exponential backoff, and graceful retry logic for maximum reliability.

📊 Statistics Endpoint

Real-time activation counters, success rates, and uptime metrics — exposed via /api/stats.

🚀 Vercel Ready

Ships with vercel.json and serverless API handlers. Deploy globally with a single command.

🌐 Web Interface

A clean, modern UI included in the public/ directory. Both auto and manual flows supported.

---

🧠 How It Works

🔄 The Full Pipeline

```
╔══════════════════════════════════════════════════════════════════════╗
║                         AM-REVERSE PIPELINE                          ║
╠══════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐          ║
║   │  Step 1  │──▶│  Step 2  │──▶│  Step 3  │──▶│  Step 4  │          ║
║   │  INIT    │   │  EMAIL   │   │  LINK    │   │  POLL    │          ║
║   └──────────┘   └──────────┘   └──────────┘   └──────────┘          ║
║        │              │              │              │                 ║
║        ▼              ▼              ▼              ▼                 ║
║   Fetch domain   Generate addr   Send magic    Watch inbox           ║
║                                                                      ║
║   ┌──────────┐   ┌──────────┐   ┌──────────┐                         ║
║   │  Step 5  │──▶│  Step 6  │──▶│  Step 7  │                         ║
║   │  VERIFY  │   │ PREMIUM  │   │   DONE   │                         ║
║   └──────────┘   └──────────┘   └──────────┘                         ║
║        │              │              │                               ║
║        ▼              ▼              ▼                               ║
║   Extract code   Activate plan   Return data                         ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

📋 Detailed Step-by-Step Flow

🔵 Step 1 — Init

Fetch the list of available domains from the temp-mail provider.

```json
{ "step": "init", "message": "mengambil domain..." }
```

🟢 Step 2 — Email

Generate a unique disposable address using a random identifier.

```json
{ "step": "email", "message": "email dibuat: neo-abc123@247chats.com" }
```

🟡 Step 3 — Link

Request Alight Motion to send a magic link to the generated address.

```json
{ "step": "link", "message": "link terkirim, menunggu inbox..." }
```

🟠 Step 4 — Poll

Continuously check the inbox (up to 90 seconds) until the magic link arrives.

```json
{ "step": "poll", "message": "link diterima di inbox" }
```

🟣 Step 5 — Verify

Extract the oobCode from the magic link and verify it against the auth service.

```json
{ "step": "verify", "message": "verifikasi berhasil" }
```

🔴 Step 6 — Premium

Use the resulting idToken to activate the premium subscription.

```json
{ "step": "premium", "message": "mengaktifkan premium..." }
```

✅ Step 7 — Done

Return full account details along with the complete execution log.

```json
{ "step": "done", "message": "premium aktif!" }
```

---

📡 API Documentation

📋 Endpoint Overview

Method Endpoint Description
POST /api/auto ⚡ One-click full automation
GET /api/email/generate 📧 Generate temp email
POST /api/send-link 📨 Send magic link
POST /api/verify-link ✅ Verify magic link
GET /api/stats 📊 Get statistics

---

⚡ POST /api/auto — One-Click Auto Premium

Recommended endpoint. Generates a temp email, sends the magic link, polls the inbox, verifies, and activates premium — all in one request.

Request

```http
POST /api/auto HTTP/1.1
Host: localhost:3300
Content-Type: application/json

{}
```

Response — Success

```json
{
  "success": true,
  "message": "premium aktif untuk neo-abc123@247chats.com",
  "data": {
    "email": "neo-abc123@247chats.com",
    "uid": "U12345678",
    "orderId": "neo-a1b2c3d4e5f6",
    "status": "ACTIVE",
    "idToken": "eyJhbG...VCJ9...",
    "validUntil": "13 September 2027"
  },
  "log": [
    { "step": "init",    "message": "mengambil domain..." },
    { "step": "email",   "message": "email dibuat: neo-abc123@247chats.com" },
    { "step": "link",    "message": "link terkirim, menunggu inbox..." },
    { "step": "poll",    "message": "link diterima di inbox" },
    { "step": "verify",  "message": "verifikasi berhasil" },
    { "step": "premium", "message": "mengaktifkan premium..." },
    { "step": "done",    "message": "premium aktif!" }
  ]
}
```

Response Fields

Field Type Description
success boolean Whether the activation succeeded
message string Human-readable result message
data.email string The generated temp email address
data.uid string Alight Motion user ID
data.orderId string Internal order identifier
data.status string Account status (ACTIVE, PENDING, etc.)
data.idToken string JWT auth token for the account
data.validUntil string Premium expiry date
log[] array Step-by-step execution trace

Error Responses

Status Meaning Solution
429 Rate limit exceeded Wait and retry
500 Polling timed out Retry the request
502 Temp-mail provider unavailable Retry after a moment

cURL Example

```bash
curl -X POST http://localhost:3300/api/auto \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

📧 GET /api/email/generate — Generate Temporary Email

Returns a freshly generated disposable email address ready to receive magic links.

Request

```http
GET /api/email/generate HTTP/1.1
Host: localhost:3300
```

Response

```json
{
  "success": true,
  "email": "neo-abc123@247chats.com",
  "domain": "247chats.com"
}
```

Response Fields

Field Type Description
success boolean Whether generation succeeded
email string Full email address
domain string Domain portion of the address

cURL Example

```bash
curl http://localhost:3300/api/email/generate
```

---

📨 POST /api/send-link — Send Magic Link

Triggers the activation email delivery to the specified address.

Request

```http
POST /api/send-link HTTP/1.1
Host: localhost:3300
Content-Type: application/json

{
  "email": "user@example.com"
}
```

Request Fields

Field Type Required Description
email string ✅ Target email address

Response

```json
{
  "success": true,
  "message": "magic link terkirim ke user@example.com"
}
```

cURL Example

```bash
curl -X POST http://localhost:3300/api/send-link \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com"}'
```

---

✅ POST /api/verify-link — Verify Magic Link

Verifies the magic link and returns premium account details upon success.

Request

```http
POST /api/verify-link HTTP/1.1
Host: localhost:3300
Content-Type: application/json

{
  "email": "user@example.com",
  "magicLink": "https://example.com/oobCode=..."
}
```

Request Fields

Field Type Required Description
email string ✅ The email used during activation
magicLink string ✅ Full magic link containing oobCode

Response

```json
{
  "success": true,
  "data": {
    "uid": "U12345678",
    "idToken": "eyJhbG...VCJ9...",
    "status": "ACTIVE",
    "validUntil": "13 September 2027"
  }
}
```

cURL Example

```bash
curl -X POST http://localhost:3300/api/verify-link \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","magicLink":"https://example.com/oobCode=..."}'
```

---

📊 GET /api/stats — Get Statistics

Returns activation counters and usage statistics.

Request

```http
GET /api/stats HTTP/1.1
Host: localhost:3300
```

Response

```json
{
  "success": true,
  "totalActivations": 128,
  "successRate": "94.5%",
  "uptime": "99.8%"
}
```

Response Fields

Field Type Description
success boolean Whether the request succeeded
totalActivations number Total successful activations
successRate string Percentage of successful attempts
uptime string Service uptime percentage

---

🚀 Deployment

☁️ Deploy to Vercel

Recommended for production. Global CDN, automatic HTTPS, zero config.

```bash
# 1️⃣ Install Vercel CLI
npm i -g vercel

# 2️⃣ Login to your account
vercel login

# 3️⃣ Deploy 🚀
vercel
```

That's it — your instance is live in seconds.

💡 Pro Tip: Link your Vercel project to a Git repository for automatic deployments on every push. Every commit becomes a live preview URL.

🖥️ Run Locally

```bash
# 1️⃣ Install dependencies
npm install

# 2️⃣ Start the server
node server.js

# 3️⃣ Open in your browser
# → http://localhost:3300
```

⚙️ The local server runs on port 3300 by default. Override it via the PORT environment variable.

🐳 Docker (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3300
CMD ["node", "server.js"]
```

```bash
docker build -t am-reverse .
docker run -p 3300:3300 am-reverse
```

---

🧪 Quick Test

⚡ Auto Mode (One-Click)

```bash
curl -X POST http://localhost:3300/api/auto \
  -H "Content-Type: application/json" \
  -d '{}'
```

📧 Generate Email

```bash
curl http://localhost:3300/api/email/generate
```

📨 Send Link

```bash
curl -X POST http://localhost:3300/api/send-link \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com"}'
```

✅ Verify Link

```bash
curl -X POST http://localhost:3300/api/verify-link \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","magicLink":"https://example.com/oobCode=..."}'
```

📊 Get Stats

```bash
curl http://localhost:3300/api/stats
```

---

📁 Project Structure

```
am-reverse/
│
├── 📂 api/                          # Serverless API handlers (Vercel functions)
│   ├── ⚡ auto.js                   # One-click full automation
│   ├── 📨 send-link.js              # Send magic link
│   ├── ✅ verify-link.js            # Verify magic link
│   ├── 📊 stats.js                  # Statistics endpoint
│   └── 📂 email/
│       └── 📧 generate.js           # Temp email generator
│
├── 📂 public/                       # Web interface assets
│   ├── 🌐 index.html                # Main UI page
│   ├── 🎨 style.css                 # Stylesheet
│   └── ⚙️ app.js                    # Frontend logic
│
├── 🖥️ server.js                     # Local development server
├── 🚀 vercel.json                   # Vercel deployment config
├── 📦 package.json                  # Dependencies & scripts
├── 📄 LICENSE                       # MIT license
└── 📘 README.md                     # You are here
```

---

🔧 Configuration

AM-Reverse works out of the box with no required environment variables.

⚙️ Optional Settings

Variable Default Description
PORT 3300 Local server port
POLL_TIMEOUT 90000 Inbox polling timeout (ms)
POLL_INTERVAL 3000 Interval between inbox checks (ms)

🛠️ Example .env

```env
PORT=3300
POLL_TIMEOUT=90000
POLL_INTERVAL=3000
```

---

❓ Troubleshooting

<details>
<summary><b>⏱️ Inbox polling timed out</b></summary>

Cause: The temp-mail provider took longer than 90 seconds to deliver the magic link.

Solution:

· Retry the /api/auto request
· Check that the provider is reachable at tempmail.yandez.my.id
· Increase POLL_TIMEOUT if delivery is consistently slow

</details>

<details>
<summary><b>🔑 Invalid <code>oobCode</code></b></summary>

Cause: The magic link is expired, already used, or malformed.

Solution:

· Re-send the link via /api/send-link
· Ensure the magicLink field contains the full URL with oobCode=
· Verify the email matches the one used to request the link

</details>

<details>
<summary><b>🌐 502 from temp-mail provider</b></summary>

Cause: Upstream rate-limiting or temporary downtime.

Solution:

· Wait a moment and retry
· Check provider status at tempmail.yandez.my.id
· Reduce request frequency if hitting rate limits

</details>

<details>
<summary><b>🖥️ Local server won't start</b></summary>

Cause: Missing dependencies, wrong Node version, or port conflict.

Solution:

· Ensure Node.js 18+ is installed (node -v)
· Run npm install to install dependencies
· Check that port 3300 is free, or set PORT to another value

</details>

---

⚠️ Notes & Disclaimer

[!WARNING]
This project is provided for educational and research purposes only.

· 🎓 Educational use only — intended for learning about auth flows, API design, and automation.
· 🛡️ Use at your own risk — no warranties, no guarantees, no liability for any damages.
· 🔗 Not affiliated with Alight Motion, its parent company, or any temporary email provider.
· ⏱️ The /api/auto endpoint generates a random temp email, polls the inbox for up to 90 seconds, and activates premium automatically.
· ❗ Respect the terms of service of all involved platforms.
· 🚫 Do not use this project for commercial gain, abuse, or mass automation.
· 📜 The authors assume no responsibility for how this tool is used by third parties.

---

🤝 Contributing

Contributions, issues, and feature requests are welcome!

🐛 Found a Bug?

Open an issue with:

· Description of the problem
· Steps to reproduce
· Expected vs. actual behavior
· Environment (Node version, OS, deployment target)

✨ Have a Feature Idea?

Open a discussion or submit a pull request directly.

🔀 Pull Request Workflow

```bash
# 1️⃣ Fork the repository
# 2️⃣ Clone your fork
git clone https://github.com/<your-username>/am-reverse.git

# 3️⃣ Create a feature branch
git checkout -b feature/amazing-feature

# 4️⃣ Make your changes
git commit -m "feat: add amazing feature"

# 5️⃣ Push to your fork
git push origin feature/amazing-feature

# 6️⃣ Open a Pull Request 🚀
```

📋 Commit Convention

Prefix Usage
feat: New feature
fix: Bug fix
docs: Documentation update
refactor: Code refactor
chore: Maintenance

---

📄 License

This project is licensed under the MIT License — see the LICENSE file for full details.

```
MIT License

Copyright (c) 2024 AM-Reverse

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

---

<div align="center">

⭐ Show Your Support

If this project helped you, consider giving it a star — it means a lot!

https://img.shields.io/badge/⭐-Star%20this%20repo-yellow?style=for-the-badge

---

Made with ❤️ for the community

</div>
