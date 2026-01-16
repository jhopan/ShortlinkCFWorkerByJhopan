# 🚀 Cloudflare Workers URL Shortener + QR Code Generator

![Version](https://img.shields.io/badge/version-2.0-blue)
![Size](https://img.shields.io/badge/size-36KB-green)
![License](https://img.shields.io/badge/license-MIT-yellow)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-orange)

**URL Shortener lengkap dengan QR Code Generator yang berjalan 100% di Cloudflare Workers Free Plan.**

Buat shortlink, generate QR code dengan logo custom, track analytics, dan manage semua dari dashboard modern - semua gratis!

🌐 **Demo:** [https://url-shortener.wijayantiquick.workers.dev](https://url-shortener.wijayantiquick.workers.dev/shortlink)

---

## ✨ Fitur Unggulan

### 🔗 URL Shortener

- **Custom Slug**: Buat shortlink dengan nama yang mudah diingat
- **Auto Slug**: Generate random slug otomatis
- **Workers.dev Support**: Gratis tanpa perlu domain pribadi
- **Custom Domain**: Support wildcard subdomain (optional)

### 📱 QR Code Generator

- **3 Format**: PNG, JPG, SVG
- **Logo Support**: Upload logo di tengah QR (max 200KB)
- **HD Quality**: 2400x2400px untuk PNG/JPG
- **Smart Margin**: 10% white space untuk scanability sempurna
- **Client-side Conversion**: Logo di PNG/JPG menggunakan Canvas API

### 📊 Dashboard & Analytics

- **Click Tracking**: Monitor jumlah klik per link
- **Expiration Timer**: Countdown hari tersisa
- **Bulk Management**: Create, view, delete multiple links
- **Search & Filter**: Cari link berdasarkan slug/URL
- **Black & White Theme**: Desain minimal dan elegant

### 🔐 Security & Management

- **Login System**: Cookie-based authentication (24 jam)
- **Password Protection**: Secure admin access
- **Link Expiration**: Auto-delete setelah expired
- **Subdomain Isolation**: Organize links by category
- **Blocked Subdomains**: Reserved keywords protection

### 🎨 Custom Features

- **Landing Pages**: Custom message sebelum redirect
- **Logo Upload**: Base64 conversion otomatis
- **Multi-format QR**: Choose format saat download
- **Copy to Clipboard**: One-click copy shortlink

---

## 📦 Quick Start (5 Menit)

### 1. Install Wrangler CLI

```bash
npm install -g wrangler
wrangler login
```

### 2. Clone Repository

```bash
git clone https://github.com/jhopan/ShortlinkCFWorkerByJhopan.git
cd ShortlinkCFWorkerByJhopan
```

### 3. Setup KV Namespace

```bash
wrangler kv:namespace create SHORTLINKS
```

**Output:**

```
{ binding = "SHORTLINKS", id = "abc123def456..." }
```

**Copy ID** tersebut!

### 4. Edit wrangler.toml

```toml
name = "url-shortener"  # Ganti dengan nama worker Anda
main = "index.js"
compatibility_date = "2024-01-01"

[[kv_namespaces]]
binding = "SHORTLINKS"
id = "PASTE_ID_KV_DISINI"  # 👈 Paste ID dari langkah 3
```

### 5. Konfigurasi Admin

Edit `index.js` baris 45-47:

```javascript
const C = {
  CD: "", // Custom domain (kosongkan untuk workers.dev)
  APath: "/shortlink", // Path untuk dashboard
  APass: "GANTI_PASSWORD_ANDA", // 👈 WAJIB GANTI!
  AEmail: "GANTI_EMAIL_ANDA", // 👈 WAJIB GANTI!
  BS: ["www", "admin", "api", "mail", "smtp", "ftp", "qr"],
  ML: 100,
  DS: "go",
};
```

### 6. Deploy

```bash
wrangler deploy
```

### 7. Akses Dashboard

```
https://nama-worker-anda.workers.dev/shortlink
```

Login dengan email & password yang Anda set di step 5.

**Selesai!** 🎉

---

## 🎯 Cara Menggunakan

### Membuat Shortlink

1. **Login** ke dashboard
2. **Isi form**:
   - **Slug**: `github` (nama pendek)
   - **URL**: `https://github.com/jhopan`
   - **Expiration**: `30` (hari, optional)
   - **Logo**: Upload gambar (optional, max 200KB)
   - **Landing**: Pesan welcome (optional)
3. **Click** "Create Shortlink"

**Hasil:**

```
✅ Shortlink: https://worker-anda.workers.dev/github
📱 QR Code: Download PNG/JPG/SVG
```

### Download QR Code

1. **Pilih format**:
   - **PNG** - High quality, logo support ⭐
   - **JPG** - Smaller file, logo support
   - **SVG** - Vector, infinite zoom
2. **Click** "📥 Download HD"

**QR Code Features:**

- ✅ Logo di tengah (20% ukuran QR)
- ✅ Margin 200px (10%) di semua sisi
- ✅ White background
- ✅ HD 2400x2400px (PNG/JPG)

### Custom Landing Page

Tambahkan pesan sebelum redirect:

```
Landing Message: "Selamat datang! Anda akan diarahkan ke GitHub saya."
```

**User Experience:**

1. User klik shortlink
2. Muncul landing page dengan pesan Anda
3. Auto-redirect dalam 3 detik (+ tombol manual)

---

## 📁 Struktur Project

```
📦 ShortlinkCFWorkerByJhopan/
│
├── 📄 index.js              # ⭐ File utama (UPLOAD INI)
├── 📄 wrangler.toml         # ⚙️ Config Cloudflare Workers
├── 📄 package.json          # 📦 Dependencies
├── 📄 .gitignore            # 🚫 Git ignore
├── 📄 .env.example          # 🔐 Environment template
│
├── 📂 scripts/              # 🛠️ Automation tools (UPLOAD INI)
│   ├── setup.ps1            # Windows PowerShell setup
│   ├── setup.sh             # Linux/Mac Bash setup
│   ├── setup-linux.sh       # Linux specific
│   ├── clear-kv.ps1         # Clear KV data (Windows)
│   └── clear-kv.sh          # Clear KV data (Linux/Mac)
│
└── 📄 README.md             # 📖 Dokumentasi (file ini)
```

### 📌 File yang TIDAK di-upload

| File                              | Alasan                         |
| --------------------------------- | ------------------------------ |
| `index-V1.js`                     | Berisi kredensial akun pribadi |
| `index-Pengembangan-Custom-QR.js` | Masih dalam development        |

**PENTING:** Jangan upload file V1 atau file pengembangan ke GitHub untuk keamanan!

---

## 🛠️ Scripts Otomatis

### Setup Lengkap (Recommended)

**Windows:**

```powershell
.\scripts\setup.ps1
```

**Linux/Mac:**

```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

**Script ini akan:**

1. ✅ Check instalasi Wrangler
2. ✅ Login ke Cloudflare
3. ✅ Create KV namespace
4. ✅ Update wrangler.toml otomatis
5. ✅ Deploy worker

### Clear KV Data

**Windows:**

```powershell
.\scripts\clear-kv.ps1
```

**Linux/Mac:**

```bash
chmod +x scripts/clear-kv.sh
./scripts/clear-kv.sh
```

⚠️ **WARNING:** Akan menghapus SEMUA data (links, stats, subdomains)

---

## 🌐 Custom Domain (Optional)

### Kenapa Pakai Custom Domain?

**Tanpa domain:**

```
https://worker-anda.workers.dev/github
```

**Dengan domain:**

```
https://go.yourdomain.com/github
https://blog.yourdomain.com/post1
https://promo.yourdomain.com/sale
```

### Setup

#### 1. Update index.js

```javascript
const C = {
  CD: "yourdomain.com", // 👈 Domain Anda
  // ... config lainnya
};
```

#### 2. DNS di Cloudflare

**Dashboard Cloudflare → DNS → Add Record:**

| Type  | Name | Content                 | Proxy      |
| ----- | ---- | ----------------------- | ---------- |
| CNAME | \*   | nama-worker.workers.dev | ✅ Proxied |

#### 3. Routes di wrangler.toml

```toml
[[routes]]
pattern = "*.yourdomain.com/*"
zone_name = "yourdomain.com"
```

#### 4. Deploy

```bash
wrangler deploy
```

**Test:**

```
https://go.yourdomain.com/github  ✅
https://blog.yourdomain.com/post1 ✅
```

---

## 💡 Technical Details

### Arsitektur

```
┌──────────────────┐
│   User Browser   │
└────────┬─────────┘
         │ HTTPS Request
         ▼
┌──────────────────────────┐
│  Cloudflare Workers      │
│                          │
│  • Route Handler         │
│  • Authentication        │
│  • QR Generation (SVG)   │
│  • Link Validation       │
└────────┬─────────────────┘
         │
         ▼
┌──────────────────────────┐
│   KV Namespace           │
│                          │
│  Key: subdomain:slug     │
│  Value: {                │
│    url, exp, logo,       │
│    landing, clicks       │
│  }                       │
└──────────────────────────┘
```

### Teknologi Stack

| Component | Technology                       |
| --------- | -------------------------------- |
| Runtime   | Cloudflare Workers (V8 Isolates) |
| Storage   | Cloudflare KV (Key-Value)        |
| QR Base   | qrserver.com API                 |
| QR Logo   | Client-side Canvas API           |
| Auth      | Cookie-based (Base64)            |
| Frontend  | Vanilla JavaScript               |
| Theme     | Black & White Minimal            |

### Data Structure

**KV Key Format:**

```
subdomain:slug
```

**KV Value (JSON):**

```json
{
  "url": "https://example.com",
  "exp": 1737072000000,
  "logo": "data:image/png;base64,...",
  "landing": "Welcome message",
  "clicks": 42
}
```

**Special Keys:**

```
subdomain-list → ["go", "blog", "promo"]
```

### QR Code Generation

#### SVG Format (Server-side)

```xml
<svg width="2000" height="2000">
  <rect fill="white"/>                     <!-- Background -->
  <image href="data:image/png;base64,..."/> <!-- QR -->
  <rect fill="white" rx="6"/>              <!-- Logo BG -->
  <image href="logo.png"/>                 <!-- Logo -->
</svg>
```

#### PNG/JPG Format (Client-side)

```javascript
1. Workers generate SVG dengan logo
2. Browser fetch SVG
3. Load SVG ke Image object
4. Create Canvas 2400x2400px
5. Fill white background
6. Draw SVG centered (margin 200px)
7. Convert Canvas → Blob (PNG/JPG, 95% quality)
8. Trigger download
```

**Kenapa client-side?**

- Cloudflare Workers tidak punya Canvas API
- Tidak bisa merge/composite raster images
- Client-side conversion gratis & unlimited
- Browser support: Chrome, Firefox, Safari, Edge

---

## 📊 Cloudflare Free Plan Limits

| Resource    | Limit       | Usage        | Status  |
| ----------- | ----------- | ------------ | ------- |
| Worker Size | 1 MB        | 36 KB        | 3.6% ✅ |
| KV Reads    | 100,000/day | Per redirect | ✅      |
| KV Writes   | 1,000/day   | Per create   | ✅      |
| KV Storage  | 1 GB        | ~1KB/link    | ✅      |
| Requests    | 100,000/day | All traffic  | ✅      |
| CPU Time    | 10ms/req    | ~2-5ms avg   | ✅      |

**Estimasi Kapasitas:**

- **Links:** ~1,000,000 links (1GB storage)
- **Redirects:** 100,000/day
- **QR Downloads:** Unlimited (cached)

---

## 🐛 Troubleshooting

### Error: "Unauthorized"

**Penyebab:** Password/email salah atau cookie expired

**Solusi:**

```bash
# 1. Check index.js → APass & AEmail
# 2. Clear browser cookies
# 3. Re-deploy
wrangler deploy
```

### Error: "KV namespace not found"

**Penyebab:** KV ID salah atau tidak terbind

**Solusi:**

```bash
# 1. List KV namespaces
wrangler kv:namespace list

# 2. Copy ID yang benar

# 3. Update wrangler.toml
[[kv_namespaces]]
binding = "SHORTLINKS"
id = "PASTE_ID_DISINI"

# 4. Deploy ulang
wrangler deploy
```

### QR Code Error / Tidak Muncul

**Penyebab:** Logo terlalu besar atau format tidak didukung

**Solusi:**

1. Check logo size < 200KB
2. Format supported: PNG, JPG, GIF
3. Compress image: [TinyPNG.com](https://tinypng.com)
4. Clear browser cache
5. Try SVG format (paling stable)

### Link Tidak Redirect

**Penyebab:** URL invalid, expired, atau slug salah

**Solusi:**

1. Check URL valid (harus `https://` atau `http://`)
2. Check expiration belum lewat
3. Check slug format: lowercase, no space
4. Check di dashboard → link masih ada?

### Deploy Gagal

**Solusi:**

```bash
# Clear cache
wrangler dev --local=false

# Re-login
wrangler logout
wrangler login

# Deploy dengan verbose log
wrangler deploy --verbose
```

---

## 🚀 Advanced Features

### Bulk Link Creation

**Menggunakan API:**

```javascript
// Contoh create 100 links
for (let i = 1; i <= 100; i++) {
  await fetch("https://worker.workers.dev/api/links", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: "auth=YOUR_AUTH_COOKIE",
    },
    body: JSON.stringify({
      sub: "go",
      slug: `link${i}`,
      url: `https://example.com/page${i}`,
      exp: null,
    }),
  });
}
```

### API Endpoints

**Semua endpoint memerlukan auth cookie:**

#### GET /api/links?sub={subdomain}

List semua links di subdomain

**Response:**

```json
[
  {
    "slug": "github",
    "url": "https://github.com/jhopan",
    "clicks": 42,
    "exp": 1737072000000,
    "logo": "data:image/png;base64,...",
    "landing": "Welcome!"
  }
]
```

#### POST /api/links

Create link baru

**Request:**

```json
{
  "sub": "go",
  "slug": "github",
  "url": "https://github.com/jhopan",
  "exp": 1737072000000,
  "logo": "data:image/png;base64,...",
  "landing": "Welcome message"
}
```

#### DELETE /api/links

Hapus link

**Request:**

```json
{
  "sub": "go",
  "slug": "github"
}
```

#### GET /api/subdomains

List semua subdomains

#### POST /api/subdomains

Tambah subdomain baru

**Request:**

```json
{
  "subdomain": "blog"
}
```

### Export Data

**Menggunakan Wrangler:**

```bash
# Export semua KV data
wrangler kv:key list --binding=SHORTLINKS --prefix="go:" > links.txt

# Get specific link
wrangler kv:key get "go:github" --binding=SHORTLINKS
```

---

## 🎨 Customization

### Ubah Theme

Edit `index.js` bagian CSS:

```javascript
// Line ~500: Dashboard theme
<style>
  body {
    background: #f5f5f5;  /* Ganti dengan warna favorit */
    color: #000;
  }
  .card {
    background: #fff;
    border: 1px solid #e0e0e0;
  }
</style>
```

### Ubah Path Dashboard

```javascript
const C = {
  APath: "/admin", // Ganti dari /shortlink ke /admin
  // ...
};
```

Akses: `https://worker.workers.dev/admin`

### Custom Blocked Subdomains

```javascript
const C = {
  BS: ["www", "admin", "api", "internal", "test"],
  // Tambah subdomain yang mau diblokir
};
```

### Change Default Subdomain

```javascript
const C = {
  DS: "s", // Ganti dari "go" ke "s"
  // Link akan jadi: worker.dev/slug (subdomain "s")
};
```

---

## 🔒 Security Best Practices

### 1. Strong Password

```javascript
// ❌ JANGAN:
APass: "123456";

// ✅ LAKUKAN:
APass: "My$tr0ngP@ssw0rd!2024";
```

### 2. Unique Path

```javascript
// ❌ JANGAN:
APath: "/admin"; // Terlalu umum

// ✅ LAKUKAN:
APath: "/my-secret-panel-xyz";
```

### 3. Environment Variables

**Jangan hardcode credentials di code!**

**Better approach:**

```javascript
// wrangler.toml
[vars];
ADMIN_PASS = "secret123";
ADMIN_EMAIL = "admin@example.com";

// index.js
const C = {
  APass: env.ADMIN_PASS,
  AEmail: env.ADMIN_EMAIL,
};
```

### 4. Rate Limiting

**Tambah rate limit untuk API:**

```javascript
// Simple rate limit (dalam development)
const rateLimits = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const limit = rateLimits.get(ip) || { count: 0, reset: now + 60000 };

  if (now > limit.reset) {
    limit.count = 0;
    limit.reset = now + 60000;
  }

  limit.count++;
  rateLimits.set(ip, limit);

  return limit.count <= 100; // 100 requests per minute
}
```

---

## 📈 Performance Tips

### 1. Enable Caching

QR codes sudah di-cache 24 jam:

```javascript
headers: {
  "Cache-Control": "public, max-age=86400"
}
```

### 2. Optimize Logo

- Compress dengan TinyPNG
- Resize ke max 500x500px
- Format PNG lebih baik dari JPG untuk logo

### 3. Clean Expired Links

Jalankan periodik:

```bash
# Clear expired links manually
wrangler kv:key list --binding=SHORTLINKS | grep "exp" | ...
```

### 4. Monitor Usage

```bash
# Check KV storage
wrangler kv:key list --binding=SHORTLINKS | wc -l

# Check worker logs
wrangler tail
```

---

## 🤝 Contributing

Contributions are welcome!

**Cara kontribusi:**

1. Fork repository
2. Create feature branch
   ```bash
   git checkout -b feature/AmazingFeature
   ```
3. Commit changes
   ```bash
   git commit -m 'Add some AmazingFeature'
   ```
4. Push to branch
   ```bash
   git push origin feature/AmazingFeature
   ```
5. Open Pull Request

**Guidelines:**

- ✅ Test di local dulu (`wrangler dev`)
- ✅ Keep file size < 100KB
- ✅ Add comments untuk code baru
- ✅ Update README jika perlu

---

## 📝 Roadmap

### ✅ Completed (v2.0)

- [x] URL Shortener with workers.dev
- [x] QR Code with logo (PNG/JPG/SVG)
- [x] Link expiration & auto-delete
- [x] Dashboard with analytics
- [x] Login system
- [x] Custom landing pages
- [x] Subdomain management
- [x] Client-side QR conversion
- [x] Black & white theme
- [x] File size optimization (36KB)

### 🚧 In Progress

- [ ] Custom QR colors & presets
- [ ] Bulk CSV upload
- [ ] Export analytics to CSV
- [ ] Password-protected links

### 💡 Future Ideas

- [ ] Link scheduling
- [ ] QR templates gallery
- [ ] Multi-user support
- [ ] Webhook notifications
- [ ] REST API with API keys
- [ ] Link preview cards (Open Graph)
- [ ] A/B testing support

---

## 📄 License

**MIT License**

```
Copyright (c) 2026 Jhopan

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
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Free to use, modify, and distribute! ❤️

---

## 📞 Support

**Punya pertanyaan atau issue?**

- 🐛 **Bug Report:** [GitHub Issues](https://github.com/jhopan/ShortlinkCFWorkerByJhopan/issues)
- 💡 **Feature Request:** [GitHub Discussions](https://github.com/jhopan/ShortlinkCFWorkerByJhopan/discussions)
- 📧 **Email:** (Isi email Anda jika mau)

---

## ⭐ Credits

**Built with:**

- ☁️ [Cloudflare Workers](https://workers.cloudflare.com/)
- 🔑 [Cloudflare KV](https://www.cloudflare.com/products/workers-kv/)
- 📱 [QR Server API](https://goqr.me/api/)
- 🎨 Vanilla JavaScript (No framework!)

**Special thanks:**

- Cloudflare team untuk platform gratis yang luar biasa
- QR Server API untuk free QR generation
- Community untuk feedback dan suggestions

---

## 🎉 Quick Reference

### Instalasi 1-Line (Windows)

```powershell
git clone https://github.com/jhopan/ShortlinkCFWorkerByJhopan.git; cd ShortlinkCFWorkerByJhopan; .\scripts\setup.ps1
```

### Instalasi 1-Line (Linux/Mac)

```bash
git clone https://github.com/jhopan/ShortlinkCFWorkerByJhopan.git && cd ShortlinkCFWorkerByJhopan && chmod +x scripts/setup.sh && ./scripts/setup.sh
```

### Deploy Ulang

```bash
wrangler deploy
```

### Check Logs

```bash
wrangler tail
```

### Update Code

```bash
git pull origin main
wrangler deploy
```

---

## 🌟 Star History

Jika project ini membantu, jangan lupa kasih ⭐ di GitHub!

```bash
# Clone & setup dalam 5 menit
git clone https://github.com/jhopan/ShortlinkCFWorkerByJhopan.git
```

---

**Made with ❤️ by [Jhopan](https://github.com/jhopan)**

**Powered by Cloudflare Workers Free Plan** ☁️

---

### 📸 Screenshots

> Upload screenshots dashboard Anda di folder `screenshots/` dan uncomment bagian ini

<!--
![Dashboard](screenshots/dashboard.png)
![Create Link](screenshots/create.png)
![QR Download](screenshots/qr.png)
![Landing Page](screenshots/landing.png)
-->

---

**⚡ Fast. Free. Forever.**
