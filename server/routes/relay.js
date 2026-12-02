import { Router } from "express";

const r = Router();
const BASES = {
  openrouter: "https://openrouter.ai/api/v1",
  openai: "https://api.openai.com/v1",
  xai: "https://api.x.ai/v1",
  groq: "https://api.groq.com/openai/v1",
  deepseek: "https://api.deepseek.com/v1",
  mistral: "https://api.mistral.ai/v1",
  google: "https://generativelanguage.googleapis.com/v1beta/openai",
  anthropic: "https://api.anthropic.com/v1"
};

r.post("/:prov", async (req, res) => {
  const base = BASES[req.params.prov];
  if (!base) return res.status(400).json({ error: "provider tidak dikenal" });
  const key = req.headers["x-key"] || (req.params.prov === "openrouter" ? process.env.OPENROUTER_KEY : "");
  if (!key) return res.status(401).json({ error: "key kosong" });

  const anth = req.params.prov === "anthropic";
  const h = { "content-type": "application/json" };
  if (anth) { h["x-api-key"] = key; h["anthropic-version"] = "2023-06-01"; }
  else h.authorization = `Bearer ${key}`;
  if (req.params.prov === "openrouter") { h["http-referer"] = req.headers.origin || "https://darkk1p4y"; h["x-title"] = "DarkK1pL4Y"; }

  try {
    const up = await fetch(`${base}/chat/completions`, { method: "POST", headers: h, body: JSON.stringify(req.body) });
    res.status(up.status);
    res.set("content-type", up.headers.get("content-type") || "application/json");
    res.set("x-accel-buffering", "no");
    if (!up.body) return res.end();
    const rd = up.body.getReader();
    for (;;) {
      const { value, done } = await rd.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (e) { res.status(502).json({ error: e.message }); }
});

export default r;
