import { Router } from "express";
import { get, set, ttl } from "../lib/cache.js";

const r = Router();
const allow = () => (process.env.ALLOW_PROXY || "").split(",").map(s => s.trim()).filter(Boolean);

r.get("/", async (req, res) => {
  const target = req.query.url;
  if (!target) return res.status(400).json({ error: "url wajib" });
  let u;
  try { u = new URL(target); } catch { return res.status(400).json({ error: "url invalid" }); }
  const list = allow();
  if (list.length && !list.some(h => u.hostname.endsWith(h))) return res.status(403).json({ error: "host tidak diizinkan" });

  const hit = get(target);
  if (hit) { res.set("x-cache", "hit"); return send(hit); }

  try {
    const up = await fetch(u, {
      headers: {
        "user-agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36",
        accept: req.headers.accept || "*/*",
        "accept-language": "id,en;q=0.8"
      },
      redirect: "follow"
    });
    const buf = Buffer.from(await up.arrayBuffer());
    const out = { status: up.status, type: up.headers.get("content-type") || "application/octet-stream", buf };
    set(target, out, ttl());
    send(out);
  } catch (e) {
    res.status(502).json({ error: "gagal ambil: " + e.message });
  }

  function send(o) {
    res.status(o.status);
    res.set("content-type", o.type);
    res.set("x-frame-options", "ALLOWALL");
    res.removeHeader("content-security-policy");
    res.set("cache-control", "public, max-age=300");
    res.send(o.buf);
  }
});

export default r;
