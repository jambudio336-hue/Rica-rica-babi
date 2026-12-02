import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import proxy from "./routes/proxy.js";
import dracin from "./routes/dracin.js";
import news from "./routes/news.js";
import relay from "./routes/relay.js";
import media from "./routes/media.js";

const app = express();
const PORT = process.env.PORT || 8787;

app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.ORIGIN === "*" ? true : process.env.ORIGIN }));
app.use(compression());
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_, r) => r.json({ ok: true, v: 4 }));
app.use("/api/proxy", proxy);
app.use("/api/dracin", dracin);
app.use("/api/news", news);
app.use("/api/relay", relay);
app.use("/api", media);

app.use((e, _, r, __) => r.status(e.status || 500).json({ error: e.message }));

app.listen(PORT, () => console.log(`darkk1p4y backend :${PORT}`));
