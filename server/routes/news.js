import { Router } from "express";
import * as cheerio from "cheerio";
import { get, set } from "../lib/cache.js";

const r = Router();
const FEEDS = {
  forex: ["https://www.forexlive.com/feed/news", "https://www.fxstreet.com/rss/news"],
  crypto: ["https://cointelegraph.com/rss", "https://www.coindesk.com/arc/outboundfeeds/rss/"],
  macro: ["https://feeds.bbci.co.uk/news/business/rss.xml", "https://www.cnbc.com/id/100003114/device/rss/rss.html"]
};

r.get("/", async (req, res) => {
  const topic = req.query.topic || "forex";
  const feeds = FEEDS[topic] || FEEDS.forex;
  const key = "news:" + topic;
  const hit = get(key);
  if (hit) return res.json(hit);

  const out = [];
  for (const f of feeds) {
    try {
      const xml = await (await fetch(f, { headers: { "user-agent": "darkk1p4y/4" } })).text();
      const $ = cheerio.load(xml, { xmlMode: true });
      $("item").slice(0, 20).each((_, it) => {
        out.push({
          title: $(it).find("title").first().text().trim(),
          link: $(it).find("link").first().text().trim(),
          at: $(it).find("pubDate").first().text().trim(),
          src: new URL(f).hostname
        });
      });
    } catch {}
  }
  out.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  const payload = { topic, at: new Date().toISOString(), items: out.slice(0, 40) };
  set(key, payload, 180);
  res.json(payload);
});

export default r;
