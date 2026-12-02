const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const escape = esc;

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|\W)\*([^*\n]+)\*/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|\s)(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
}

export function md(src) {
  const lines = String(src).split("\n");
  let out = "", inCode = false, lang = "", buf = [], list = null;

  const flushList = () => { if (list) { out += `</${list}>`; list = null; } };

  for (const raw of lines) {
    const fence = raw.match(/^```(\w+)?\s*(.*)$/);
    if (fence) {
      if (!inCode) {
        flushList(); inCode = true; lang = (fence[1] || "text").toLowerCase(); buf = [];
        out += `<pre data-lang="${esc(lang)}"><div class="code-bar"><span>${esc(lang)}</span><button data-copy>copy</button></div><code>`;
      } else {
        out += esc(buf.join("\n")) + "</code></pre>";
        inCode = false;
      }
      continue;
    }
    if (inCode) { buf.push(raw); continue; }

    if (/^\s*$/.test(raw)) { flushList(); continue; }
    const h = raw.match(/^(#{1,3})\s+(.*)$/);
    if (h) { flushList(); out += `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`; continue; }
    if (/^\s*[-*]\s+/.test(raw)) { if (list !== "ul") { flushList(); out += "<ul>"; list = "ul"; } out += `<li>${inline(raw.replace(/^\s*[-*]\s+/, ""))}</li>`; continue; }
    if (/^\s*\d+\.\s+/.test(raw)) { if (list !== "ol") { flushList(); out += "<ol>"; list = "ol"; } out += `<li>${inline(raw.replace(/^\s*\d+\.\s+/, ""))}</li>`; continue; }
    if (/^>\s?/.test(raw)) { flushList(); out += `<blockquote>${inline(raw.replace(/^>\s?/, ""))}</blockquote>`; continue; }
    if (/^---+$/.test(raw.trim())) { flushList(); out += "<hr>"; continue; }
    flushList(); out += `<p>${inline(raw)}</p>`;
  }
  if (inCode) out += esc(buf.join("\n")) + "</code></pre>";
  flushList();
  return out;
}

/* ekstrak artefak: ```lang path/file.ext */
export function artifacts(src) {
  const re = /```([\w+-]+)[ \t]+([^\n]*?)\n([\s\S]*?)```/g;
  const files = []; let m;
  while ((m = re.exec(src))) {
    const path = (m[2] || "").trim();
    if (!path || /^[\w.+-]+$/.test(path) === false && !path.includes("/") && !path.includes(".")) continue;
    files.push({ lang: m[1], path: path.replace(/^\/+/, ""), code: m[3] });
  }
  return files;
}
