import { artifacts } from "./md.js";

const wrap = document.getElementById("cvWrap");
const frame = document.getElementById("cvFrame");
const codeEl = document.getElementById("cvCode");
const filesEl = document.getElementById("cvFiles");
const body = document.getElementById("cvBody");
let files = [], current = null;

export function open(src) {
  files = artifacts(src);
  if (!files.length) return false;
  render();
  wrap.classList.add("on");
  return true;
}
export function close() { wrap.classList.remove("on"); frame.srcdoc = ""; }
export function isOpen() { return wrap.classList.contains("on"); }

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

function bundle() {
  const byPath = Object.fromEntries(files.map(f => [f.path, f.code]));
  let html = byPath["index.html"] || "";
  if (!html) {
    const css = files.filter(f => /\.css$/.test(f.path)).map(f => f.code).join("\n");
    const js = files.filter(f => /\.js$/.test(f.path)).map(f => f.code).join("\n");
    const bodyHtml = files.filter(f => /\.html?$/.test(f.path)).map(f => f.code).join("\n");
    html = `<!doctype html><meta charset="utf-8"><style>${css}</style>${bodyHtml}<script>${js}<\/script>`;
  } else {
    html = html
      .replace(/<link[^>]+href="([^"]+\.css)"[^>]*>/g, (m, p) => `<style>${byPath[p.replace(/^\.?\//, "")] || ""}</style>`)
      .replace(/<script[^>]+src="([^"]+\.js)"[^>]*><\/script>/g, (m, p) => `<script>${byPath[p.replace(/^\.?\//, "")] || ""}<\/script>`);
  }
  return html;
}

function render() {
  frame.srcdoc = bundle();
  filesEl.textContent = files.map(f => f.path).join("  ·  ");
  select(files[0].path);
  body.classList.remove("code");
  document.querySelectorAll("[data-cv]").forEach(t => t.classList.toggle("on", t.dataset.cv === "prev"));
}

function select(path) {
  current = path;
  const f = files.find(x => x.path === path);
  codeEl.textContent = f ? f.code : "";
}

document.querySelectorAll("[data-cv]").forEach(t => t.addEventListener("click", () => {
  document.querySelectorAll("[data-cv]").forEach(x => x.classList.toggle("on", x === t));
  body.classList.toggle("code", t.dataset.cv === "code");
}));

document.getElementById("cvClose").addEventListener("click", close);
document.getElementById("cvOpen").addEventListener("click", () => {
  const w = window.open("", "_blank");
  if (w) { w.document.write(bundle()); w.document.close(); }
});
document.getElementById("cvDownload").addEventListener("click", () => {
  const html = bundle();
  const blob = new Blob([html], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "darkk1p4y-artifact.html";
  a.click(); URL.revokeObjectURL(a.href);
});
