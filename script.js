"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

/* ---------- Markdown → HTML (safe: escape first, then format) ---------- */
function esc(s){
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function safeUrl(url){
  const u = url.trim();
  return /^(https?:\/\/|mailto:|#|\/)/i.test(u) ? u : "#";
}
function inline(text){
  const codes = [];
  let t = esc(text).replace(/`([^`]+)`/g, (m, c) => {
    codes.push(c);
    return "\u0000" + (codes.length - 1) + "\u0000";
  });
  const stash = html => { codes.push(html); return "\u0001" + (codes.length - 1) + "\u0001"; };
  t = t
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) =>
      stash(`<img src="${safeUrl(src)}" alt="${alt}" loading="lazy">`))
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) =>
      stash(`<a href="${safeUrl(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`))
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/(^|[^A-Za-z0-9])_([^_\n]+)_/g, "$1<em>$2</em>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>");
  return t
    .replace(/\u0001(\d+)\u0001/g, (m, i) => codes[+i])
    .replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[+i]}</code>`);
}
function splitRow(line){
  return line.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
}
function mdToHtml(md){
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;
  const isBlockStart = l =>
    /^#{1,6}\s/.test(l) || /^```/.test(l) || /^>\s?/.test(l) ||
    /^\s*([-*+]|\d+[.)])\s+/.test(l) || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l);
  while (i < lines.length){
    const line = lines[i];
    if (!line.trim()){ i++; continue; }
    if (/^```/.test(line)){
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h){ out.push(`<h${h[1].length}>${inline(h[2].trim())}</h${h[1].length}>`); i++; continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)){ out.push("<hr>"); i++; continue; }
    if (/^>\s?/.test(line)){
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(buf.join(" "))}</blockquote>`);
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length &&
        /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1]) && lines[i+1].includes("-")){
      const head = splitRow(line); i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(splitRow(lines[i++]));
      out.push("<table><thead><tr>" + head.map(c => `<th>${inline(c)}</th>`).join("") +
        "</tr></thead><tbody>" +
        rows.map(r => "<tr>" + head.map((_, j) => `<td>${inline(r[j] || "")}</td>`).join("") + "</tr>").join("") +
        "</tbody></table>");
      continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)){
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) &&
             (/^\s*\d+[.)]\s+/.test(lines[i])) === ordered){
        const raw = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, "");
        const task = raw.match(/^\[([ xX])\]\s+(.*)$/);
        if (task){
          const done = task[1].toLowerCase() === "x";
          items.push(`<li class="task${done ? " done" : ""}"><input type="checkbox" disabled${done ? " checked" : ""}>${inline(task[2])}</li>`);
        } else items.push(`<li>${inline(raw)}</li>`);
      }
      out.push(`<${ordered ? "ol" : "ul"}>${items.join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    const buf = [line.trim()]; i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i]) &&
           !(lines[i].includes("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1])))
      buf.push(lines[i++].trim());
    out.push(`<p>${inline(buf.join(" "))}</p>`);
  }
  return out.join("\n");
}

/* ---------- Templates & sample ---------- */
const SAMPLE = `# Welcome to Markdown Studio ✎

**Likho idhar, dikhe udhar.** Left side jo bhi Markdown likhoge, right side usi waqt sundar page ban jayega.

## Kya-kya hota hai yahan?

- [x] Live preview, bina refresh
- [x] Documents browser mein autosave
- [ ] Apni pehli note likhna
- [ ] .md ya .html export karna

> "Pehla draft hamesha kharab hota hai — isiliye likhna shuru karna hi asli kaam hai."

## Ek chhoti table

| Feature | Kaam |
| --- | --- |
| Templates | Blog, README, meeting, study |
| Outline | Headings se seedha jump |
| Export | .md, .html, print |

Code bhi chalega: \`console.log("namaste")\`

---

Upar toolbar se **bold**, *italic*, link sab ek click mein. Ab ye text mita ke apna likho!`;

const TEMPLATES = {
  blog: { title: "Mera naya blog post", body:
`# Post ka title yahan

Ek strong pehli line — reader ko rokne wali.

## Kahani kahan se shuru hui

Yahan apna experience likho. Chhote paragraphs, saaf baat.

## Maine kya seekha

- Pehli seekh
- Dusri seekh
- Teesri seekh

> Ek line jo yaad rahe.

## Aakhir mein

Reader ko ek chhota sa next step do.

---
*Dhanyavaad padhne ke liye!*` },
  readme: { title: "Project README", body:
`# Project ka naam

Ek line mein batao ye kya karta hai aur kiske liye hai.

## Features

- [x] Pehla feature
- [x] Dusra feature
- [ ] Aane wala feature

## Chalana kaise hai

\`\`\`
npm install
npm start
\`\`\`

## Tech

| Hissa | Tool |
| --- | --- |
| Frontend | HTML, CSS, JS |
| Hosting | GitHub Pages |

## License

MIT — use karo, badlo, baanto.` },
  meeting: { title: "Meeting notes", body:
`# Meeting — topic yahan

**Date:** aaj ki tareekh
**Log:** kaun-kaun tha

## Baatein jo hui

- Pehla point
- Dusra point

## Faisle

> Jo decide hua, ek line mein.

## Action items

- [ ] Kaam 1 — kiski zimmedari, kab tak
- [ ] Kaam 2 — kiski zimmedari, kab tak

## Agli meeting

Kab aur kis baare mein.` },
  study: { title: "Study notes", body:
`# Topic ka naam

## Samajhna kya hai

Apne shabdon mein 2-3 line ki summary.

## Main points

1. Pehla concept — example ke saath
2. Dusra concept — example ke saath
3. Teesra concept

## Yaad rakhne wali baatein

> Formula / definition / trick yahan.

## Khud se sawaal

- [ ] Kya main ye bina dekhe samjha sakta hoon?
- [ ] Ek example khud se bana sakta hoon?` }
};

/* ---------- State ---------- */
const LS_DOCS = "likho-docs-v1", LS_THEME = "likho-theme";
const editor = $("#editor"), preview = $("#preview"), titleInput = $("#docTitle");
let docs = [], activeId = null, saveTimer = null;

function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function loadDocs(){
  try { docs = JSON.parse(localStorage.getItem(LS_DOCS)) || []; } catch { docs = []; }
  if (!Array.isArray(docs) || !docs.length){
    docs = [{ id: uid(), title: "Welcome to Markdown Studio", body: SAMPLE, updated: Date.now() }];
  }
  activeId = docs[0].id;
}
function persist(){
  try { localStorage.setItem(LS_DOCS, JSON.stringify(docs)); } catch { /* storage full/blocked */ }
}
function activeDoc(){ return docs.find(d => d.id === activeId) || docs[0]; }
function setSaveState(text){ $("#saveState").textContent = text; }
function scheduleSave(){
  setSaveState("Likha ja raha…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const d = activeDoc();
    d.title = titleInput.value.trim() || "Untitled note";
    d.body = editor.value;
    d.updated = Date.now();
    docs.sort((a, b) => b.updated - a.updated);
    persist(); renderDocList();
    setSaveState("Saved ✓");
  }, 450);
}

/* ---------- Rendering ---------- */
function countUp(el, target){
  const from = parseInt(el.dataset.val || "0", 10);
  el.dataset.val = target;
  if (from === target){ el.textContent = target.toLocaleString("en-IN"); return; }
  const t0 = performance.now(), dur = 550;
  (function tick(t){
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (target - from) * e).toLocaleString("en-IN");
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
function render(){
  const md = editor.value;
  preview.innerHTML = md.trim()
    ? mdToHtml(md)
    : `<p class="empty-note">Khaali page… left mein kuch likho, yahan jaadu hoga ✎</p>`;
  const words = (md.match(/\S+/g) || []).length;
  const headings = (md.match(/^#{1,6}\s+/gm) || []).length;
  countUp($("#statWords"), words);
  countUp($("#statChars"), md.length);
  countUp($("#statRead"), Math.max(words ? 1 : 0, Math.ceil(words / 200)));
  countUp($("#statHeadings"), headings);
  renderOutline(md);
}
function renderOutline(md){
  const list = $("#outline"), empty = $("#outlineEmpty");
  list.innerHTML = "";
  const lines = md.split("\n");
  let found = 0;
  lines.forEach((line, idx) => {
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    if (!m) return;
    found++;
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lvl" + m[1].length;
    btn.textContent = m[2].replace(/[*_`]/g, "");
    btn.title = "Editor mein is heading par jao";
    btn.addEventListener("click", () => jumpToLine(idx));
    li.appendChild(btn);
    list.appendChild(li);
  });
  empty.hidden = found > 0;
}
function jumpToLine(lineIdx){
  const lines = editor.value.split("\n");
  let pos = 0;
  for (let i = 0; i < lineIdx; i++) pos += lines[i].length + 1;
  setView(window.innerWidth <= 900 ? "write" : currentView());
  editor.focus();
  editor.setSelectionRange(pos, pos + (lines[lineIdx] || "").length);
  const lh = parseFloat(getComputedStyle(editor).lineHeight) || 25;
  editor.scrollTop = Math.max(0, lineIdx * lh - 60);
  toast("Heading par pahunche 🎯");
}
function fmtDate(ts){
  const d = new Date(ts), today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? "Aaj " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
function renderDocList(){
  const list = $("#docList");
  list.innerHTML = "";
  docs.forEach(d => {
    const li = document.createElement("li");
    li.className = "doc-item" + (d.id === activeId ? " active" : "");
    const words = (d.body.match(/\S+/g) || []).length;
    const open = document.createElement("button");
    open.type = "button"; open.className = "doc-open";
    open.innerHTML = `<b></b><span>${words} words · ${fmtDate(d.updated)}</span>`;
    open.querySelector("b").textContent = d.title || "Untitled note";
    open.addEventListener("click", () => openDoc(d.id));
    const del = document.createElement("button");
    del.type = "button"; del.className = "doc-del"; del.textContent = "🗑";
    del.title = "Delete document"; del.setAttribute("aria-label", "Delete " + (d.title || "document"));
    del.addEventListener("click", () => deleteDoc(d.id));
    li.append(open, del);
    list.appendChild(li);
  });
}
function openDoc(id){
  const d = docs.find(x => x.id === id);
  if (!d) return;
  activeId = id;
  titleInput.value = d.title;
  editor.value = d.body;
  render(); renderDocList(); setSaveState("Saved ✓");
}
function newDoc(title, body){
  const d = { id: uid(), title: title || "Untitled note", body: body || "", updated: Date.now() };
  docs.unshift(d); persist();
  openDoc(d.id);
  editor.focus();
  return d;
}
function deleteDoc(id){
  const d = docs.find(x => x.id === id);
  if (!d) return;
  if (!confirm(`"${d.title}" delete kar dein? Ye wapas nahi aayegi.`)) return;
  docs = docs.filter(x => x.id !== id);
  if (!docs.length) docs = [{ id: uid(), title: "Untitled note", body: "", updated: Date.now() }];
  persist();
  openDoc(docs[0].id);
  toast("Document delete ho gayi 🗑");
}

/* ---------- View switch ---------- */
function currentView(){ return $("#panes").dataset.view; }
function setView(view){
  $("#panes").dataset.view = view;
  $$(".view-switch button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
}
$$(".view-switch button").forEach(b =>
  b.addEventListener("click", () => setView(b.dataset.view)));
if (window.innerWidth <= 900) setView("write");

/* ---------- Toolbar / editing helpers ---------- */
function wrapSelection(before, after, placeholder){
  const s = editor.selectionStart, e = editor.selectionEnd;
  const sel = editor.value.slice(s, e) || placeholder;
  editor.setRangeText(before + sel + after, s, e, "end");
  editor.focus();
  editor.setSelectionRange(s + before.length, s + before.length + sel.length);
  onEdit();
}
function prefixLines(prefix){
  const s = editor.selectionStart, e = editor.selectionEnd;
  const start = editor.value.lastIndexOf("\n", s - 1) + 1;
  let end = editor.value.indexOf("\n", e);
  if (end === -1) end = editor.value.length;
  const block = editor.value.slice(start, end) || "text";
  const replaced = block.split("\n").map((l, i) =>
    (typeof prefix === "function" ? prefix(i) : prefix) + l.replace(/^#{1,6}\s+/, "")).join("\n");
  editor.setRangeText(replaced, start, end, "end");
  editor.focus();
  onEdit();
}
function insertBlock(text){
  const s = editor.selectionStart;
  const needsBreak = s > 0 && editor.value[s - 1] !== "\n";
  editor.setRangeText((needsBreak ? "\n\n" : "") + text + "\n", s, editor.selectionEnd, "end");
  editor.focus();
  onEdit();
}
const ACTIONS = {
  h1: () => prefixLines("# "),
  h2: () => prefixLines("## "),
  bold: () => wrapSelection("**", "**", "bold text"),
  italic: () => wrapSelection("*", "*", "italic text"),
  strike: () => wrapSelection("~~", "~~", "kata hua"),
  code: () => wrapSelection("`", "`", "code"),
  link: () => {
    const s = editor.selectionStart, e = editor.selectionEnd;
    const sel = editor.value.slice(s, e) || "link text";
    editor.setRangeText(`[${sel}](https://example.com)`, s, e, "end");
    editor.focus();
    const urlStart = s + sel.length + 3;
    editor.setSelectionRange(urlStart, urlStart + "https://example.com".length);
    onEdit();
  },
  quote: () => prefixLines("> "),
  ul: () => prefixLines("- "),
  ol: () => prefixLines(i => `${i + 1}. `),
  task: () => prefixLines("- [ ] "),
  table: () => insertBlock("| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |"),
  hr: () => insertBlock("---")
};
$$(".toolbar button").forEach(b =>
  b.addEventListener("click", () => ACTIONS[b.dataset.act] && ACTIONS[b.dataset.act]()));

editor.addEventListener("keydown", ev => {
  const mod = ev.ctrlKey || ev.metaKey;
  if (mod && ev.key.toLowerCase() === "b"){ ev.preventDefault(); ACTIONS.bold(); }
  else if (mod && ev.key.toLowerCase() === "i"){ ev.preventDefault(); ACTIONS.italic(); }
  else if (mod && ev.key.toLowerCase() === "k"){ ev.preventDefault(); ACTIONS.link(); }
  else if (mod && ev.key.toLowerCase() === "s"){
    ev.preventDefault();
    const d = activeDoc();
    d.title = titleInput.value.trim() || "Untitled note";
    d.body = editor.value; d.updated = Date.now();
    persist(); renderDocList(); setSaveState("Saved ✓");
    toast("Save ho gaya ✓");
  }
  else if (ev.key === "Tab"){
    ev.preventDefault();
    editor.setRangeText("  ", editor.selectionStart, editor.selectionEnd, "end");
    onEdit();
  }
});

/* ---------- Copy / download / print ---------- */
let toastTimer = null;
function toast(msg){
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  requestAnimationFrame(() => t.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => { t.hidden = true; }, 350);
  }, 2400);
}
async function copyText(text, msg){
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta);
    ta.select(); document.execCommand("copy"); ta.remove();
    toast(msg);
  }
}
function slug(name){
  return (name || "markdown-note").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "markdown-note";
}
function download(filename, content, type){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
$("#copyMd").addEventListener("click", () => copyText(editor.value, "Markdown copy ho gaya 📋"));
$("#copyHtml").addEventListener("click", () => copyText(mdToHtml(editor.value), "HTML copy ho gaya 📋"));
$("#downloadMd").addEventListener("click", () => {
  download(slug(titleInput.value) + ".md", editor.value, "text/markdown;charset=utf-8");
  toast(".md download ho gaya ⬇");
});
$("#downloadHtml").addEventListener("click", () => {
  const title = esc(titleInput.value.trim() || "Markdown note");
  const html = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${title}</title>\n<style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:0 20px;line-height:1.7;color:#22302a}code{background:#ece3d0;padding:1px 6px;border-radius:6px}pre{background:#22302a;color:#f0e6cf;padding:16px;border-radius:12px;overflow-x:auto}pre code{background:none}blockquote{border-left:4px solid #c97b2d;margin:1em 0;padding:8px 18px;background:#f3ddba}table{border-collapse:collapse}th,td{border:1px solid #ddd0b8;padding:8px 12px}img{max-width:100%}</style>\n</head>\n<body>\n${mdToHtml(editor.value)}\n</body>\n</html>`;
  download(slug(titleInput.value) + ".html", html, "text/html;charset=utf-8");
  toast(".html download ho gaya ⬇");
});
$("#printBtn").addEventListener("click", () => window.print());

/* ---------- Docs & templates ---------- */
$("#newDoc").addEventListener("click", () => {
  newDoc("Untitled note", "# Nayi note\n\n");
  toast("Nayi document ready ✎");
});
$$("[data-template]").forEach(b => b.addEventListener("click", () => {
  const t = TEMPLATES[b.dataset.template];
  if (!t) return;
  newDoc(t.title, t.body);
  toast("Template khul gaya ⚡");
  $(".studio").scrollIntoView({ behavior: "smooth", block: "start" });
}));

/* ---------- Theme ---------- */
function applyTheme(dark){
  document.body.classList.toggle("dark", dark);
  $("#themeBtn").textContent = dark ? "☀️" : "🌙";
  try { localStorage.setItem(LS_THEME, dark ? "dark" : "light"); } catch { /* ignore */ }
}
$("#themeBtn").addEventListener("click", () =>
  applyTheme(!document.body.classList.contains("dark")));
try { applyTheme(localStorage.getItem(LS_THEME) === "dark"); } catch { applyTheme(false); }

/* ---------- Wire up ---------- */
function onEdit(){ render(); scheduleSave(); }
editor.addEventListener("input", onEdit);
titleInput.addEventListener("input", scheduleSave);

$$(".grid .card").forEach((c, i) => c.style.setProperty("--i", i));
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } });
}, { threshold: 0.08 });
$$(".reveal").forEach(el => io.observe(el));

loadDocs();
openDoc(activeId);
