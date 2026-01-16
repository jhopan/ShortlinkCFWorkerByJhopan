/**
 * ============================================
 * Cloudflare Workers URL Shortener v2.0
 * ============================================
 *
 * Fitur Lengkap:
 * ✅ URL Shortener dengan workers.dev support
 * ✅ QR Code dengan logo customizable (PNG/JPG/SVG)
 * ✅ Link expiration dengan auto-delete
 * ✅ Dashboard dengan statistik klik
 * ✅ Login system (cookie-based)
 * ✅ Custom landing page per link
 * ✅ Subdomain management
 * ✅ File size: 36KB (3.6% dari limit 1MB)
 *
 * ============================================
 * CARA INSTALL:
 * ============================================
 *
 * 1. INSTALL WRANGLER (jika belum):
 *    npm install -g wrangler
 *
 * 2. LOGIN KE CLOUDFLARE:
 *    wrangler login
 *
 * 3. BUAT KV NAMESPACE:
 *    wrangler kv:namespace create SHORTLINKS
 *
 * 4. COPY ID KV yang muncul (contoh: 6446bc3090ff4703bc62693709af3123)
 *
 * 5. UPDATE wrangler.toml:
 *    [[kv_namespaces]]
 *    binding = "SHORTLINKS"
 *    id = "PASTE_ID_KV_DISINI"
 *
 * 6. KONFIGURASI (edit bagian C di bawah):
 *    - APass: Ganti dengan password admin Anda
 *    - AEmail: Ganti dengan email admin Anda
 *    - CD: Isi dengan domain pribadi (atau kosongkan untuk workers.dev)
 *
 * 7. DEPLOY:
 *    wrangler deploy
 *
 * 8. AKSES DASHBOARD:
 *    https://nama-worker-anda.workers.dev/shortlink
 *
 * ============================================
 * KONFIGURASI:
 * ============================================
 */

const C = {
  // ⚙️ KONFIGURASI DOMAIN
  CD: "", // Custom Domain: Kosongkan untuk pakai workers.dev, atau isi "yourdomain.com" jika punya domain

  // 🔐 KONFIGURASI ADMIN (WAJIB DIGANTI!)
  APath: "/shortlink", // Path untuk akses dashboard (contoh: /shortlink atau /admin)
  APass: "GANTI_PASSWORD_ANDA_DISINI", // ⚠️ WAJIB GANTI! Password untuk login dashboard
  AEmail: "GANTI_EMAIL_ANDA_DISINI", // ⚠️ WAJIB GANTI! Email untuk login dashboard

  // 🚫 SUBDOMAIN YANG DIBLOKIR (reserved untuk system)
  BS: ["www", "admin", "api", "mail", "smtp", "ftp", "qr"],

  // 📊 LIMIT
  ML: 100, // Maximum links per subdomain

  // 🌐 DEFAULT
  DS: "go", // Default subdomain untuk workers.dev
};

/**
 * ============================================
 * MAIN HANDLER - Entry point untuk semua request
 * ============================================
 */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const host = url.hostname;
    const path = url.pathname;
    const sub = parseSub(host);

    // Route ke handler yang sesuai:
    if (path.startsWith(C.APath)) return handleAdmin(req, env, sub, path); // Dashboard & login
    if (path.startsWith("/qr/")) return handleQR(req, env, url); // QR code generator
    if (path.startsWith("/api/")) return handleAPI(req, env, path); // API endpoints
    return handleRedirect(req, env, sub, path, ctx); // Redirect shortlink
  },
};

/**
 * Parse subdomain dari hostname
 * - Untuk workers.dev: selalu return default subdomain ("go")
 * - Untuk custom domain: extract subdomain dari hostname
 * Contoh: blog.yourdomain.com → "blog"
 */
function parseSub(host) {
  if (host.endsWith(".workers.dev")) {
    // For workers.dev, use default subdomain since there's no real subdomain support
    return C.DS;
  }
  if (!C.CD || host === C.CD) return C.DS;
  const p = host.split(".");
  const d = C.CD.split(".");
  return p.length > d.length ? p.slice(0, p.length - d.length).join(".") : C.DS;
}

function getDomain(host) {
  return host.endsWith(".workers.dev") ? host : C.CD || host;
}

async function handleRedirect(req, env, sub, path, ctx) {
  if (C.BS.includes(sub)) return err(403, "Forbidden");
  if (path === "/" || path === "")
    return landing(sub, getDomain(req.headers.get("host")));

  const slug = path.slice(1).split("/")[0];
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return err(400, "Invalid slug");

  const k = `${sub}:${slug}`;
  const data = await env.SHORTLINKS.get(k, "json");

  if (!data) return err(404, "Shortlink not found");

  // Check expiration
  if (data.exp && data.exp < Date.now()) {
    ctx.waitUntil(deleteExpired(env, k));
    return err(
      410,
      "Link Expired",
      "This shortlink has expired and is no longer available."
    );
  }

  ctx.waitUntil(incClicks(env, k));

  // Custom landing page
  if (data.landing) {
    return customLanding(data.url, data.landing, slug);
  }

  return Response.redirect(data.url, 302);
}

async function deleteExpired(env, k) {
  await env.SHORTLINKS.delete(k);
  await env.SHORTLINKS.delete(`${k}:clicks`);
}

async function incClicks(env, k) {
  const ck = `${k}:clicks`;
  const c = await env.SHORTLINKS.get(ck);
  await env.SHORTLINKS.put(ck, (c ? parseInt(c) + 1 : 1).toString());
}

async function handleAdmin(req, env, sub, path) {
  const ap = C.APath;
  if (path === ap || path === ap + "/") {
    return new Response("", {
      status: 302,
      headers: { Location: ap + "/login" },
    });
  }

  if (path === ap + "/login") {
    if (req.method === "POST") return doLogin(req);
    return loginPage();
  }

  if (!checkAuth(req)) {
    return new Response("", {
      status: 302,
      headers: { Location: ap + "/login" },
    });
  }

  if (path === ap + "/dashboard")
    return dashboard(env, sub, getDomain(req.headers.get("host")));
  if (path === ap + "/logout") return logout();

  return err(404, "Not Found");
}

async function doLogin(req) {
  const form = await req.formData();
  const email = form.get("email");
  const pass = form.get("password");

  if (email === C.AEmail && pass === C.APass) {
    return new Response("", {
      status: 302,
      headers: {
        Location: C.APath + "/dashboard",
        "Set-Cookie": `auth=${btoa(
          email + ":" + pass
        )}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`,
      },
    });
  }

  return loginPage("Invalid email or password");
}

function checkAuth(req) {
  const cookie = req.headers.get("Cookie") || "";
  const match = cookie.match(/auth=([^;]+)/);
  if (!match) return false;

  try {
    const [e, p] = atob(match[1]).split(":");
    return e === C.AEmail && p === C.APass;
  } catch {
    return false;
  }
}

function logout() {
  return new Response("", {
    status: 302,
    headers: {
      Location: C.APath + "/login",
      "Set-Cookie": "auth=; Path=/; Max-Age=0",
    },
  });
}

/**
 * ============================================
 * API HANDLER
 * ============================================
 * Handle semua API endpoints untuk dashboard:
 *
 * GET  /api/links?sub={subdomain}     - List semua links
 * POST /api/links                     - Buat link baru
 * DELETE /api/links                   - Hapus link
 * GET  /api/subdomains                - List subdomains
 * POST /api/subdomains                - Tambah subdomain baru
 *
 * AUTHENTICATION:
 * Semua endpoint memerlukan cookie auth yang valid
 */
async function handleAPI(req, env, path) {
  console.log("API called:", req.method, path);

  if (!checkAuth(req)) {
    console.log("Auth failed for API call");
    return json({ error: "Unauthorized" }, 401);
  }

  console.log("Auth successful");

  if (path === "/api/links" && req.method === "GET") {
    const url = new URL(req.url);
    const sub = url.searchParams.get("sub") || C.DS;
    console.log("Getting links for sub:", sub);
    return getLinks(env, sub);
  }

  if (path === "/api/links" && req.method === "POST") {
    console.log("Creating new link");
    return createLink(req, env);
  }

  if (path === "/api/links" && req.method === "DELETE") {
    return deleteLink(req, env);
  }

  if (path === "/api/subdomains" && req.method === "GET") {
    return getSubdomains(env);
  }

  if (path === "/api/subdomains" && req.method === "POST") {
    return addSubdomain(req, env);
  }

  return json({ error: "Not found" }, 404);
}

async function getLinks(env, sub) {
  try {
    console.log("getLinks called for subdomain:", sub);
    const list = await env.SHORTLINKS.list({ prefix: `${sub}:` });
    console.log("KV list result:", list.keys.length, "keys found");

    const links = [];
    const seen = new Set();

    for (const key of list.keys) {
      console.log("Processing key:", key.name);
      if (key.name.includes(":clicks")) continue;
      const [s, slug] = key.name.split(":");
      if (seen.has(slug)) continue;
      seen.add(slug);

      const data = await env.SHORTLINKS.get(key.name, "json");
      if (!data) continue;

      const clicks = (await env.SHORTLINKS.get(`${key.name}:clicks`)) || "0";

      links.push({
        sub: s,
        slug,
        url: data.url,
        clicks: parseInt(clicks),
        exp: data.exp || null,
        landing: data.landing || "",
        logo: data.logo || "",
      });
    }

    console.log("Returning links:", links.length);
    return json(links);
  } catch (error) {
    console.error("Error in getLinks:", error);
    return json({ error: error.message }, 500);
  }
}

async function createLink(req, env) {
  try {
    const d = await req.json();
    const { slug, url, sub, exp, landing, logo } = d;

    console.log("createLink called:", { slug, url, sub, exp, landing, logo });

    if (!slug || !url) return json({ error: "Slug and URL required" }, 400);
    if (!/^[a-z0-9-]+$/i.test(slug))
      return json({ error: "Invalid slug" }, 400);
    if (!isValidUrl(url)) return json({ error: "Invalid URL" }, 400);

    const s = sub || C.DS;
    if (C.BS.includes(s)) return json({ error: "Subdomain not allowed" }, 400);

    const k = `${s}:${slug}`;
    console.log("Checking if key exists:", k);
    const exists = await env.SHORTLINKS.get(k);
    if (exists) return json({ error: "Slug already exists" }, 409);

    const data = {
      url,
      exp: exp || null,
      landing: landing || "",
      logo: logo || "",
    };

    console.log("Saving to KV:", k, data);
    await env.SHORTLINKS.put(k, JSON.stringify(data));
    await env.SHORTLINKS.put(`${k}:clicks`, "0");

    console.log("Link created successfully:", k);
    return json({ success: true, slug, key: k });
  } catch (error) {
    console.error("Error in createLink:", error);
    return json({ error: error.message || "Failed to create link" }, 500);
  }
}

async function deleteLink(req, env) {
  const d = await req.json();
  const { slug, sub } = d;

  const k = `${sub}:${slug}`;
  await env.SHORTLINKS.delete(k);
  await env.SHORTLINKS.delete(`${k}:clicks`);

  return json({ success: true });
}

async function getSubdomains(env) {
  const list = await env.SHORTLINKS.list();
  const subs = new Set();

  for (const key of list.keys) {
    const sub = key.name.split(":")[0];
    if (sub && !sub.includes("subdomain-list")) subs.add(sub);
  }

  // Load custom subdomains
  const custom = (await env.SHORTLINKS.get("subdomain-list", "json")) || [];
  custom.forEach((s) => subs.add(s));

  return json([...subs].sort());
}

async function addSubdomain(req, env) {
  const d = await req.json();
  const { subdomain } = d;

  if (!subdomain || !/^[a-z0-9-]+$/i.test(subdomain)) {
    return json({ error: "Invalid subdomain" }, 400);
  }

  if (C.BS.includes(subdomain)) {
    return json({ error: "Subdomain not allowed" }, 400);
  }

  const list = (await env.SHORTLINKS.get("subdomain-list", "json")) || [];
  if (!list.includes(subdomain)) {
    list.push(subdomain);
    await env.SHORTLINKS.put("subdomain-list", JSON.stringify(list));
  }

  return json({ success: true });
}

/**
 * ============================================
 * QR CODE GENERATOR
 * ============================================
 * Generate QR code untuk shortlink dengan opsi:
 * - Format: PNG, JPG, SVG
 * - Logo: Support upload logo di tengah QR
 * - Size: Custom size (default 300x300)
 * - Margin: 10% white space di semua sisi
 *
 * URL Format: /qr/{subdomain}/{slug}?size=2000&format=png&download=1
 *
 * CATATAN:
 * - PNG/JPG dengan logo diconvert di client-side (browser)
 * - SVG dengan logo di-generate langsung di Workers
 * - Margin 10% untuk scanability yang lebih baik
 */
async function handleQR(req, env, url) {
  try {
    const parts = url.pathname.split("/").filter((p) => p);
    if (parts.length < 3) return err(400, "Invalid QR URL");

    const [_, sub, slug] = parts;
    const k = `${sub}:${slug}`;
    const data = await env.SHORTLINKS.get(k, "json");

    if (!data) return err(404, "Shortlink not found");

    // Generate correct URL without subdomain for workers.dev
    const shortUrl = `https://${url.host}/${slug}`;
    const size = url.searchParams.get("size") || "300";
    const format = url.searchParams.get("format") || "png"; // png, jpg, svg
    const download = url.searchParams.get("download");

    // Generate QR code with format
    const qrResult = await genQR(shortUrl, data.logo, size, format);

    const headers = {
      "Content-Type": qrResult.type,
      "Cache-Control": "public, max-age=86400",
      "Access-Control-Allow-Origin": "*",
    };

    if (download) {
      headers[
        "Content-Disposition"
      ] = `attachment; filename="${slug}-qr.${qrResult.ext}"`;
    }

    return new Response(qrResult.data, { headers });
  } catch (error) {
    console.error("QR generation error:", error);
    return err(500, "QR generation failed: " + error.message);
  }
}

/**
 * Generate QR code dengan berbagai format
 *
 * PENTING:
 * - PNG/JPG: Generate base PNG dari API (tanpa logo)
 *   Logo akan di-overlay di client-side menggunakan Canvas API
 * - SVG: Generate SVG dengan logo embedded (langsung support logo)
 *
 * @param {string} text - URL yang akan di-encode ke QR
 * @param {string} logo - Base64 atau URL logo (optional)
 * @param {string} size - Size QR code (contoh: "2000")
 * @param {string} format - Format output: "png", "jpg", atau "svg"
 * @returns {object} {data, type, ext} - QR code data dan metadata
 */
async function genQR(text, logo, size, format = "png") {
  const s = parseInt(size);
  const encoded = encodeURIComponent(text);

  // Calculate sizes with margin
  const margin = Math.floor(s * 0.1); // 10% margin on each side
  const qrSize = s - margin * 2;

  // For PNG/JPG format - always return actual PNG binary (no logo overlay possible in Workers)
  if (format === "png" || format === "jpg") {
    // Use API with built-in margin
    const pngUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${s}x${s}&data=${encoded}&format=png&margin=4`;
    const pngResponse = await fetch(pngUrl);

    if (!pngResponse.ok) {
      throw new Error("Failed to generate PNG QR");
    }

    const pngData = await pngResponse.arrayBuffer();

    return {
      data: pngData,
      type: "image/png",
      ext: format,
    };
  }

  // For SVG format - create SVG with optional logo overlay
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encoded}&format=png&margin=0`;
  const qrResponse = await fetch(qrApiUrl);

  if (!qrResponse.ok) {
    throw new Error("Failed to generate QR code");
  }

  const qrBuffer = await qrResponse.arrayBuffer();
  const qrBase64 = btoa(String.fromCharCode(...new Uint8Array(qrBuffer)));

  let logoSvg = "";
  if (logo) {
    const logoSize = Math.floor(qrSize * 0.2);
    const logoPos = margin + Math.floor((qrSize - logoSize) / 2);
    const logoPadding = 6;
    const logoBgSize = logoSize + logoPadding * 2;
    const logoBgPos = logoPos - logoPadding;
    const escapedLogo = logo.includes("data:")
      ? logo
      : logo.replace(/&/g, "&amp;");

    logoSvg = `
  <rect x="${logoBgPos}" y="${logoBgPos}" width="${logoBgSize}" height="${logoBgSize}" fill="white" rx="6" stroke="#e0e0e0" stroke-width="2"/>
  <image x="${logoPos}" y="${logoPos}" width="${logoSize}" height="${logoSize}" href="${escapedLogo}"/>`;
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" fill="white"/>
  <image x="${margin}" y="${margin}" width="${qrSize}" height="${qrSize}" href="data:image/png;base64,${qrBase64}"/>${logoSvg}
</svg>`;

  return {
    data: svg,
    type: "image/svg+xml",
    ext: "svg",
  };
}

function isValidUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function err(code, title, msg) {
  msg = msg || title;
  return new Response(
    html(`
    <div style="font-family:system-ui;max-width:600px;margin:100px auto;text-align:center;padding:40px">
      <h1 style="font-size:72px;color:#667eea;margin:0">${code}</h1>
      <h2 style="color:#333;margin:20px 0">${title}</h2>
      <p style="color:#666">${msg}</p>
      <a href="/" style="display:inline-block;margin-top:30px;padding:12px 30px;background:#667eea;color:white;text-decoration:none;border-radius:6px">Back Home</a>
    </div>
  `),
    { status: code, headers: { "Content-Type": "text/html;charset=UTF-8" } }
  );
}

function html(body) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>URL Shortener</title></head><body style="margin:0;background:#f5f5f5;min-height:100vh">${body}</body></html>`;
}

function landing(sub, domain) {
  return new Response(
    html(`
    <div style="font-family:'Segoe UI',system-ui,-apple-system,sans-serif;max-width:600px;margin:50px auto;background:#ffffff;padding:50px;border-radius:2px;box-shadow:0 2px 40px rgba(0,0,0,0.15);border:1px solid #e0e0e0">
      <h1 style="font-size:42px;color:#000;text-align:center;margin:0 0 10px;font-weight:700;letter-spacing:-1px">URL Shortener</h1>
      <div style="text-align:center;font-size:16px;color:#666;font-weight:400;margin-bottom:40px;border-bottom:1px solid #e0e0e0;padding-bottom:20px">${domain}</div>
      <p style="color:#333;line-height:1.8;text-align:center;font-size:15px">Create short links with powerful analytics and custom QR codes.</p>
      <div style="margin:40px 0;padding:20px;background:#fafafa;border-radius:1px;border-left:3px solid #000">
        <div style="font-weight:600;color:#000;margin-bottom:5px;font-size:14px">⚡ Lightning Fast</div>
        <div style="font-size:13px;color:#666">Instant redirect via Cloudflare Edge</div>
      </div>
      <div style="margin:20px 0;padding:20px;background:#fafafa;border-radius:1px;border-left:3px solid #000">
        <div style="font-weight:600;color:#000;margin-bottom:5px;font-size:14px">📊 Click Tracking</div>
        <div style="font-size:13px;color:#666">Monitor clicks for each shortlink</div>
      </div>
      <div style="margin:20px 0;padding:20px;background:#fafafa;border-radius:1px;border-left:3px solid #000">
        <div style="font-weight:600;color:#000;margin-bottom:5px;font-size:14px">📱 QR Codes</div>
        <div style="font-size:13px;color:#666">Auto-generate QR with custom logo</div>
      </div>
      <div style="text-align:center;margin-top:40px">
        <a href="${C.APath}/login" style="display:inline-block;padding:14px 40px;background:#000;color:#fff;text-decoration:none;border-radius:1px;font-weight:600;font-size:14px;letter-spacing:0.5px;transition:all 0.2s">Admin Panel</a>
      </div>
    </div>
  `),
    { headers: { "Content-Type": "text/html;charset=UTF-8" } }
  );
}

function customLanding(targetUrl, message, slug) {
  return new Response(
    html(`
    <div style="font-family:system-ui;max-width:600px;margin:100px auto;background:white;padding:50px;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,0.2);text-align:center">
      <h1 style="font-size:36px;color:#333;margin:0 0 20px">🔗 Redirecting...</h1>
      <p style="color:#666;font-size:18px;line-height:1.6;margin:20px 0">${
        message || "You will be redirected to your destination shortly."
      }</p>
      <div style="margin:30px 0;padding:20px;background:#f7f9fc;border-radius:8px">
        <div style="font-size:14px;color:#999;margin-bottom:10px">Destination:</div>
        <a href="${targetUrl}" style="color:#667eea;font-weight:500;word-break:break-all">${targetUrl}</a>
      </div>
      <div style="margin-top:20px;font-size:14px;color:#999">Redirecting in <span id="countdown">3</span> seconds...</div>
    </div>
    <script>
      let c = 3;
      const i = setInterval(() => {
        c--;
        document.getElementById('countdown').textContent = c;
        if (c <= 0) {
          clearInterval(i);
          window.location.href = '${targetUrl}';
        }
      }, 1000);
    </script>
  `),
    { headers: { "Content-Type": "text/html;charset=UTF-8" } }
  );
}

function loginPage(error) {
  return new Response(
    html(`
    <div style="font-family:'Segoe UI',system-ui,-apple-system,sans-serif;max-width:400px;margin:100px auto;background:#fff;padding:50px;border-radius:2px;box-shadow:0 2px 40px rgba(0,0,0,0.15);border:1px solid #e0e0e0">
      <h1 style="text-align:center;color:#000;margin:0 0 10px;font-weight:700;font-size:28px;letter-spacing:-0.5px">Admin Login</h1>
      <div style="text-align:center;color:#666;margin-bottom:40px;font-size:13px;border-bottom:1px solid #e0e0e0;padding-bottom:20px">Enter your credentials</div>
      ${
        error
          ? `<div style="padding:12px;background:#000;color:#fff;border-radius:1px;margin-bottom:20px;font-size:13px;text-align:center">${error}</div>`
          : ""
      }
      <form method="POST" action="${C.APath}/login">
        <div style="margin-bottom:20px">
          <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Email</label>
          <input type="email" name="email" required style="width:100%;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;box-sizing:border-box;background:#fafafa">
        </div>
        <div style="margin-bottom:30px">
          <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Password</label>
          <input type="password" name="password" required style="width:100%;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;box-sizing:border-box;background:#fafafa">
        </div>
        <button type="submit" style="width:100%;padding:14px;background:#000;color:#fff;border:none;border-radius:1px;font-size:14px;font-weight:600;cursor:pointer;letter-spacing:0.5px;text-transform:uppercase">Login</button>
      </form>
    </div>
  `),
    { headers: { "Content-Type": "text/html;charset=UTF-8" } }
  );
}

function dashboard(env, sub, domain) {
  return new Response(
    html(`
    <div style="font-family:'Segoe UI',system-ui,-apple-system,sans-serif;max-width:1200px;margin:0 auto;padding:20px">
      <div style="background:#fff;color:#000;padding:30px;border-radius:2px;margin-bottom:30px;border:1px solid #e0e0e0;box-shadow:0 1px 3px rgba(0,0,0,0.1)">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <h1 style="margin:0 0 5px;font-size:32px;font-weight:700;letter-spacing:-1px">Dashboard</h1>
            <p style="margin:0;color:#666;font-size:14px">Manage your shortlinks</p>
          </div>
          <a href="${C.APath}/logout" style="padding:12px 24px;background:#000;color:#fff;text-decoration:none;border-radius:1px;font-size:13px;font-weight:600;letter-spacing:0.5px">LOGOUT</a>
        </div>
      </div>
      
      <div id="stats" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin-bottom:30px"></div>
      
      <div style="background:#fff;border-radius:2px;padding:40px;margin-bottom:30px;border:1px solid #e0e0e0;box-shadow:0 1px 3px rgba(0,0,0,0.1)">
        <h2 style="margin:0 0 30px;font-size:20px;color:#000;font-weight:700">Create Shortlink</h2>
        
        <div id="shortlinkPreview" style="display:none;margin-bottom:25px;padding:20px;background:#f9f9f9;border-radius:2px;border-left:4px solid #000">
          <div style="font-size:11px;color:#666;margin-bottom:8px;text-transform:uppercase;letter-spacing:1px;font-weight:600">Your Short Link</div>
          <div id="previewUrl" style="font-size:20px;color:#000;font-weight:600;word-break:break-all"></div>
        </div>
        
        <form id="createForm" style="display:grid;gap:20px">
          <div style="display:none">
            <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Subdomain</label>
            <div style="display:flex;gap:10px">
              <select id="subdomain" onchange="updatePreview()" style="flex:1;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;background:#fafafa">
                <option value="${sub}">${sub}</option>
              </select>
              <button type="button" onclick="addSub()" style="padding:14px 24px;background:#000;color:#fff;border:none;border-radius:1px;font-size:13px;cursor:pointer;font-weight:600;letter-spacing:0.5px">+ NEW</button>
            </div>
          </div>
          <div>
            <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Enter Short Link</label>
            <div style="display:flex;align-items:center;gap:10px">
              <span style="font-size:14px;color:#999">${domain}/</span>
              <input type="text" id="slug" required oninput="updatePreview()" style="flex:1;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;background:#fafafa" placeholder="keyword">
            </div>
            <div style="font-size:12px;color:#666;margin-top:5px">Example: sale2026, myproduct</div>
          </div>
          <div>
            <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Destination URL</label>
            <input type="url" id="url" required style="width:100%;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;box-sizing:border-box;background:#fafafa" placeholder="https://example.com/long-url">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px">
            <div>
              <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Expiration (days)</label>
              <input type="number" id="expDays" min="1" style="width:100%;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;box-sizing:border-box;background:#fafafa" placeholder="Never">
            </div>
            <div>
              <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Logo for QR</label>
              <div style="display:flex;gap:8px">
                <input type="url" id="logoUrl" style="flex:1;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;background:#fafafa" placeholder="https://... (URL)">
                <label style="padding:14px 20px;background:#000;color:#fff;border-radius:1px;font-size:12px;cursor:pointer;display:flex;align-items:center;white-space:nowrap">
                  📁 Upload
                  <input type="file" id="logoFile" accept="image/*" style="display:none" onchange="handleLogoUpload(this)">
                </label>
              </div>
              <div id="logoPreview" style="display:none;margin-top:8px;padding:8px;background:#f9f9f9;border-radius:2px;font-size:11px;color:#666"></div>
            </div>
          </div>
          <div>
            <label style="display:block;margin-bottom:8px;color:#000;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.5px">Custom Landing Message</label>
            <textarea id="landing" rows="2" style="width:100%;padding:14px;border:1px solid #d0d0d0;border-radius:1px;font-size:14px;box-sizing:border-box;resize:vertical;background:#fafafa" placeholder="You will be redirected to..."></textarea>
          </div>
          <button type="submit" style="padding:16px 24px;background:#000;color:#fff;border:none;border-radius:1px;font-size:14px;font-weight:600;cursor:pointer;letter-spacing:0.5px;text-transform:uppercase">Create Shortlink</button>
        </form>
      </div>
      
      <div style="background:#fff;border-radius:2px;padding:40px;border:1px solid #e0e0e0;box-shadow:0 1px 3px rgba(0,0,0,0.1)">
        <h2 style="margin:0 0 20px;font-size:20px;color:#000;font-weight:700">Shortlinks</h2>
        <div id="links"></div>
      </div>
    </div>
    
    <div id="alert" style="position:fixed;top:20px;right:20px;padding:15px 20px;border-radius:1px;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:none;z-index:1000"></div>
    
    <script>
      const domain = '${domain}';
      loadSubdomains();
      loadLinks();
      
      function updatePreview() {
        const slug = document.getElementById('slug').value;
        const preview = document.getElementById('shortlinkPreview');
        const previewUrl = document.getElementById('previewUrl');
        
        if (slug && slug.trim()) {
          preview.style.display = 'block';
          previewUrl.textContent = \`https://\${domain}/\${slug}\`;
        } else {
          preview.style.display = 'none';
        }
      }
      
      // Handle logo upload and convert to base64
      function handleLogoUpload(input) {
        const file = input.files[0];
        if (!file) return;
        
        // Check file size (max 200KB for QR overlay)
        if (file.size > 200000) {
          alert('error', 'Logo too large! Max 200KB');
          input.value = '';
          return;
        }
        
        // Check file type
        if (!file.type.startsWith('image/')) {
          alert('error', 'Please select an image file');
          input.value = '';
          return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
          const base64 = e.target.result;
          document.getElementById('logoUrl').value = base64;
          document.getElementById('logoPreview').style.display = 'block';
          document.getElementById('logoPreview').innerHTML = \`✅ Logo uploaded: \${file.name} (\${(file.size/1024).toFixed(1)}KB)\`;
        };
        reader.readAsDataURL(file);
      }
      
      document.getElementById('createForm').onsubmit = async (e) => {
        e.preventDefault();
        const sub = 'go'; // Always use 'go' for workers.dev
        const slug = document.getElementById('slug').value;
        const url = document.getElementById('url').value;
        const expDays = document.getElementById('expDays').value;
        const logo = document.getElementById('logoUrl').value; // Support URL or base64
        const landing = document.getElementById('landing').value;
        
        console.log('Creating link:', {sub, slug, url, expDays, logo: logo ? 'present' : 'none', landing});
        
        const exp = expDays ? Date.now() + (parseInt(expDays) * 86400000) : null;
        
        const r = await fetch('/api/links', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({sub, slug, url, exp, logo, landing})
        });
        
        const d = await r.json();
        console.log('Create response:', d);
        if (r.ok) {
          alert('success', 'Shortlink created!');
          document.getElementById('createForm').reset();
          document.getElementById('shortlinkPreview').style.display = 'none';
          loadLinks();
        } else {
          console.error('Create error:', d);
          alert('error', d.error);
        }
      };
      
      async function loadSubdomains() {
        const r = await fetch('/api/subdomains');
        const subs = await r.json();
        const sel = document.getElementById('subdomain');
        sel.innerHTML = subs.map(s => \`<option value="\${s}">\${s}</option>\`).join('');
      }
      
      async function addSub() {
        const s = prompt('Enter new subdomain (letters, numbers, dash only):');
        if (!s) return;
        
        const r = await fetch('/api/subdomains', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({subdomain: s})
        });
        
        if (r.ok) {
          alert('success', 'Subdomain added!');
          loadSubdomains();
        } else {
          const d = await r.json();
          alert('error', d.error);
        }
      }
      
      async function loadLinks() {
        const sub = document.getElementById('subdomain').value;
        console.log('Loading links for subdomain:', sub);
        const r = await fetch('/api/links?sub=' + sub);
        const links = await r.json();
        console.log('Received links:', links);
        
        let totalClicks = 0;
        links.forEach(l => totalClicks += l.clicks);
        
        document.getElementById('stats').innerHTML = \`
          <div style="background:white;padding:20px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08);text-align:center">
            <div style="font-size:36px;font-weight:bold;color:#000">\${links.length}</div>
            <div style="font-size:14px;color:#777;margin-top:5px">Total Links</div>
          </div>
          <div style="background:white;padding:20px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08);text-align:center">
            <div style="font-size:36px;font-weight:bold;color:#000">\${totalClicks}</div>
            <div style="font-size:14px;color:#777;margin-top:5px">Total Clicks</div>
          </div>
        \`;
        
        if (links.length === 0) {
          document.getElementById('links').innerHTML = '<p style="text-align:center;color:#999;padding:40px">No shortlinks yet</p>';
          return;
        }
        
        document.getElementById('links').innerHTML = links.map(l => {
          const shortUrl = \`https://\${domain}/\${l.slug}\`;
          const qrUrl = \`/qr/go/\${l.slug}\`;
          const expText = l.exp ? new Date(l.exp).toLocaleString() : 'Never';
          const expColor = l.exp && l.exp < Date.now() ? '#f56565' : '#48bb78';
          
          return \`
            <div style="border:1px solid #e1e8ed;border-radius:8px;padding:20px;margin-bottom:15px">
              <div style="display:grid;grid-template-columns:1fr auto;gap:20px;align-items:start">
                <div>
                  <div style="font-size:18px;font-weight:600;color:#333;margin-bottom:10px">
                    <a href="\${shortUrl}" target="_blank" style="color:#000;text-decoration:none">\${shortUrl}</a>
                    <button onclick="copy('\${shortUrl}')" style="margin-left:10px;padding:4px 8px;background:#000;color:white;border:none;border-radius:4px;font-size:11px;cursor:pointer">📋 Copy</button>
                  </div>
                  <div style="font-size:14px;color:#666;margin-bottom:8px;word-break:break-all">→ \${l.url}</div>
                  <div style="display:flex;gap:15px;font-size:13px;color:#999">
                    <span>🖱️ \${l.clicks} clicks</span>
                    <span style="color:\${expColor}">⏰ Expires: \${expText}</span>
                  </div>
                  \${l.landing ? \`<div style="margin-top:8px;font-size:13px;color:#000">💬 Custom landing: "\${l.landing}"</div>\` : ''}
                </div>
                <div style="text-align:center">
                  <div style="width:120px;height:120px;border:2px dashed #d0d0d0;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fafafa;margin-bottom:12px">
                    <div style="font-size:48px;margin-bottom:8px">📱</div>
                    <div style="font-size:11px;color:#999;font-weight:600">QR CODE</div>
                  </div>
                  <select id="qrFormat_\${l.slug}" onchange="updateFormatInfo('\${l.slug}', \${l.logo ? 'true' : 'false'})" style="width:100%;padding:6px;border:1px solid #d0d0d0;border-radius:4px;font-size:11px;margin-bottom:6px;background:#fff">
                    <option value="png">PNG - With Logo ⭐</option>
                    <option value="jpg">JPG - With Logo</option>
                    <option value="svg">SVG (Vector)</option>
                  </select>
                  <div id="formatInfo_\${l.slug}" style="font-size:9px;color:#51cf66;margin-bottom:6px;min-height:14px">✓ Logo & margin included</div>
                  <button onclick="downloadQR('\${l.sub}','\${l.slug}')" style="width:100%;padding:8px;background:#000;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;margin-bottom:6px">📥 Download HD</button>
                  <button onclick="delLink('\${l.sub}','\${l.slug}')" style="display:block;width:100%;margin-top:8px;padding:6px;background:#f56565;color:white;border:none;border-radius:4px;font-size:11px;cursor:pointer">🗑️ Delete</button>
                </div>
              </div>
            </div>
          \`;
        }).join('');
      }
      
      async function delLink(sub, slug) {
        if (!confirm(\`Delete /\${slug}?\`)) return;
        const r = await fetch('/api/links', {
          method: 'DELETE',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({sub, slug})
        });
        if (r.ok) {
          alert('success', 'Deleted!');
          loadLinks();
        }
      }
      
      function copy(text) {
        navigator.clipboard.writeText(text);
        alert('success', 'Copied to clipboard!');
      }
      
      function updateFormatInfo(slug, hasLogo) {
        const format = document.getElementById(\`qrFormat_\${slug}\`).value;
        const info = document.getElementById(\`formatInfo_\${slug}\`);
        
        if (format === 'svg') {
          info.textContent = '✓ Vector, infinite zoom';
          info.style.color = '#51cf66';
        } else if (format === 'png') {
          info.textContent = '✓ HD 2000x2000px with logo & margin';
          info.style.color = '#51cf66';
        } else {
          info.textContent = '✓ HD 2000x2000px with logo & margin';
          info.style.color = '#51cf66';
        }
      }
      
      async function downloadQR(sub, slug) {
        const format = document.getElementById(\`qrFormat_\${slug}\`).value;
        
        if (format === 'svg') {
          // Direct SVG download
          const url = \`/qr/\${sub}/\${slug}?size=1000&format=svg&download=1\`;
          const a = document.createElement('a');
          a.href = url;
          a.download = \`\${slug}-qr.svg\`;
          a.click();
          return;
        }
        
        // For PNG/JPG: Fetch SVG and convert using Canvas API
        try {
          const svgUrl = \`/qr/\${sub}/\${slug}?size=2000&format=svg&download=1\`;
          const response = await fetch(svgUrl);
          const svgText = await response.text();
          
          // Create blob from SVG
          const svgBlob = new Blob([svgText], {type: 'image/svg+xml;charset=utf-8'});
          const url = URL.createObjectURL(svgBlob);
          
          // Load SVG into image
          const img = new Image();
          img.onload = function() {
            // Create canvas with margin (10% on each side)
            const margin = 200; // 10% of 2000px
            const canvasSize = 2000 + (margin * 2); // 2400x2400
            const canvas = document.createElement('canvas');
            canvas.width = canvasSize;
            canvas.height = canvasSize;
            const ctx = canvas.getContext('2d');
            
            // White background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvasSize, canvasSize);
            
            // Draw SVG centered with margin
            ctx.drawImage(img, margin, margin, 2000, 2000);
            
            // Convert to blob and download
            canvas.toBlob(function(blob) {
              const link = document.createElement('a');
              link.href = URL.createObjectURL(blob);
              link.download = \`\${slug}-qr.\${format}\`;
              link.click();
              URL.revokeObjectURL(url);
              URL.revokeObjectURL(link.href);
            }, \`image/\${format}\`, 0.95); // 95% quality
          };
          img.src = url;
        } catch (err) {
          console.error('Conversion error:', err);
          alert('error', 'Failed to convert QR code. Please try SVG format.');
        }
      }
      
      function alert(type, msg) {
        const el = document.getElementById('alert');
        el.style.background = type === 'success' ? '#000' : '#e53e3e';
        el.style.color = '#fff';
        el.textContent = msg;
        el.style.display = 'block';
        setTimeout(() => el.style.display = 'none', 3000);
      }
    </script>
  `),
    { headers: { "Content-Type": "text/html;charset=UTF-8" } }
  );
}
