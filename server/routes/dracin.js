import { Router } from "express";
import * as cheerio from "cheerio";
import { get, set } from "../lib/cache.js";

const r = Router();
const UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36";
const SOURCES = [
  { name: "DramaBox", url: "https://dramabox.dramaboxdb.com/" },
  { name: "Dracin ID", url: "https://dracin.id/" },
  { name: "Drama China", url: "https://dramachina.co/" }
];

r.get("/sources", (_, res) => res.json(SOURCES));

r.get("/list", async (req, res) => {
  const src = req.query.url || SOURCES[0].url;
  const key = "dr:" + src;
  const hit = get(key);
  if (hit) return res.json(hit);
  try {
    const html = await (await fetch(src, { headers: { "user-agent": UA } })).text();
    const $ = cheerio.load(html);
    const base = new URL(src);
    const out = [];
    $("a").each((_, a) => {
      const img = $(a).find("img").first();
      const src2 = img.attr("src") || img.attr("data-src") || img.attr("data-original");
      if (!src2) return;
      const href = $(a).attr("href");
      if (!href) return;
      out.push({
        title: ($(a).attr("title") || img.attr("alt") || $(a).text() || "").trim().slice(0, 90),
        url: new URL(href, base).href,
        img: new URL(src2, base).href
      });
    });
    const uniq = [...new Map(out.map(o => [o.url, o])).values()].slice(0, 60);
    const payload = { source: src, count: uniq.length, items: uniq };
    set(key, payload, 900);
    res.json(payload);
  } catch (e) { res.status(502).json({ error: e.message }); }
});

r.get("/detail", async (req, res) => {
  const src = req.query.url;
  if (!src) return res.status(400).json({ error: "url wajib" });
  try {
    const html = await (await fetch(src, { headers: { "user-agent": UA } })).text();
    const $ = cheerio.load(html);
    const base = new URL(src);
    const eps = [];
    $("a").each((_, a) => {
      const t = $(a).text().trim();
      if (!/ep|episode|\d+/i.test(t)) return;
      const href = $(a).attr("href");
      if (!href) return;
      eps.push({ label: t.slice(0, 40), url: new URL(href, base).href });
    });
    const players = [];
    $("iframe").each((_, f) => { const s = $(f).attr("src") || $(f).attr("data-src"); if (s) players.push(new URL(s, base).href); });
    res.json({ title: $("title").text().trim(), poster: $("meta[property='og:image']").attr("content") || "", episodes: eps, players });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

export default r;
