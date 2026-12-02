import { Router } from "express";

const r = Router();

r.get("/tts", async (req, res) => {
  const text = (req.query.text || "").toString().slice(0, 190);
  const lang = (req.query.lang || "id").toString().slice(0, 5);
  if (!text) return res.status(400).json({ error: "text wajib" });
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`;
  try {
    const up = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
    res.set("content-type", "audio/mpeg");
    res.set("cache-control", "public, max-age=86400");
    res.send(Buffer.from(await up.arrayBuffer()));
  } catch (e) { res.status(502).json({ error: e.message }); }
});

r.get("/img", async (req, res) => {
  const p = (req.query.prompt || "").toString().slice(0, 900);
  if (!p) return res.status(400).json({ error: "prompt wajib" });
  const seed = req.query.seed || Math.floor(Math.random() * 1e6);
  const w = Math.min(Number(req.query.w) || 1024, 1536);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=${w}&height=${w}&nologo=true&seed=${seed}`;
  try {
    const up = await fetch(url);
    res.set("content-type", up.headers.get("content-type") || "image/jpeg");
    res.set("cache-control", "public, max-age=604800");
    res.send(Buffer.from(await up.arrayBuffer()));
  } catch (e) { res.status(502).json({ error: e.message }); }
});

export default r;
