// Genera una tarjeta estilo «neofetch» con datos reales de la cuenta.
// Uso: GITHUB_TOKEN=... node scripts/neofetch.mjs [salida.svg]
// Sin token también funciona, pero GitHub limita a 60 consultas por hora.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const USER = process.env.GH_USER || "dojedacifuentes";
const OUT = process.argv[2] || "assets/neofetch.svg";
const TOKEN = process.env.GITHUB_TOKEN || "";

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "perfil-neofetch",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}
async function safe(p, fallback) {
  try { return await p; } catch (e) { if (!e.message.endsWith("404")) console.warn("aviso:", e.message); return fallback; }
}

const user = await gh(`/users/${USER}`);
let repos = [];
for (let page = 1; page < 10; page++) {
  const batch = await gh(`/users/${USER}/repos?per_page=100&page=${page}&type=owner`);
  repos.push(...batch);
  if (batch.length < 100) break;
}
repos = repos.filter((r) => !r.fork);
const live = repos.filter((r) => r.homepage && /^https?:\/\//.test(r.homepage)).length;

// Lenguajes por bytes y frameworks por package.json.
const langs = {};
const stack = { next: 0, react: 0, three: 0, phaser: 0, "framer-motion": 0, "@supabase/supabase-js": 0, vite: 0, zustand: 0 };
await Promise.all(
  repos.filter((r) => r.size > 0).map(async (r) => {
    const l = await safe(gh(`/repos/${USER}/${r.name}/languages`), {});
    for (const [k, v] of Object.entries(l)) langs[k] = (langs[k] || 0) + v;
    const pkg = await safe(gh(`/repos/${USER}/${r.name}/contents/package.json`), null);
    if (pkg && pkg.content) {
      try {
        const j = JSON.parse(Buffer.from(pkg.content, "base64").toString("utf8"));
        const deps = { ...(j.dependencies || {}), ...(j.devDependencies || {}) };
        for (const k of Object.keys(stack)) if (deps[k]) stack[k]++;
      } catch {}
    }
  }),
);
const commits = await safe(gh(`/search/commits?q=author:${USER}&per_page=1`), { total_count: null });

const total = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
const top = Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 5)
  .map(([k, v]) => [k, (v / total) * 100]);
const days = Math.floor((Date.now() - new Date(user.created_at)) / 86400000);
const latest = repos.filter((r) => r.name.toLowerCase() !== USER.toLowerCase()).sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))[0];
const ago = (d) => {
  const h = Math.floor((Date.now() - new Date(d)) / 3600000);
  return h < 1 ? "hace minutos" : h < 24 ? `hace ${h} h` : `hace ${Math.floor(h / 24)} d`;
};
const names = { next: "Next.js", react: "React", three: "Three.js", phaser: "Phaser", "framer-motion": "Framer Motion", "@supabase/supabase-js": "Supabase", vite: "Vite", zustand: "Zustand" };
const stackTxt = Object.entries(stack).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 5)
  .map(([k, n]) => `${names[k]}×${n}`).join("  ");

// ---------- dibujo ----------
const C = { bg: "#05080d", win: "#0a0f16", green: "#00ff9c", cyan: "#5ccfe6", violet: "#c792ea", text: "#d7dae0", dim: "#5c6773", amber: "#ffcc66" };
const LANGC = { TypeScript: "#3178c6", JavaScript: "#f1e05a", HTML: "#e34c26", CSS: "#663399", Python: "#3572A5", Shell: "#89e051", PowerShell: "#012456", MDX: "#fcb32c" };
const FONT = "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,'DejaVu Sans Mono',Menlo,monospace";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const art = [
  "               .               ",
  "               |               ",
  "     __________|__________     ",
  "    |          |          |    ",
  "   / \\         |         / \\   ",
  "  /   \\        |        /   \\  ",
  " /     \\       |       /     \\ ",
  "'-------'      |      '-------'",
  "               |               ",
  "      01001001 | 01000001      ",
  "             __|__             ",
  "            |_____|            ",
];

const info = [
  [["diego", C.green], ["@", C.dim], ["github", C.green]],
  [["──────────────────", C.dim]],
  [["Usuario   ", C.cyan], [USER, C.text]],
  [["Oficio    ", C.cyan], ["Derecho × IA × código", C.text]],
  [["Base      ", C.cyan], ["PUCV · Escuela de Derecho", C.text]],
  [["Uptime    ", C.cyan], [`${days} días en GitHub`, C.text]],
  [["Repos     ", C.cyan], [`${repos.filter((r) => !r.private).length} públicos · ${live} desplegados`, C.text]],
  ...(commits.total_count ? [[["Commits   ", C.cyan], [`${commits.total_count.toLocaleString("es-CL")} en ramas principales`, C.text]]] : []),
  [["Shell     ", C.cyan], [top.slice(0, 3).map(([k]) => k).join(" · "), C.text]],
  [["Stack     ", C.cyan], [stackTxt || "Next.js · React · Three.js", C.text]],
  [["Último    ", C.cyan], [`${latest.name} `, C.amber], [`(${ago(latest.pushed_at)})`, C.dim]],
  [["Proyecto  ", C.cyan], ["EVA", C.violet], [" — Entidad de Vigilancia y Autonomía", C.text]],
];

const W = 1200, FS = 16, LH = 26, PAD = 44, CW = FS * 0.6;
const artX = PAD + 12, infoX = PAD + 31 * CW + 70;
const H = Math.max(art.length, info.length + 4) * LH + PAD * 2 + 10;

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="neofetch de ${USER}">
<defs>
  <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <linearGradient id="artg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.green}"/><stop offset="1" stop-color="${C.cyan}"/></linearGradient>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#fff" opacity="0.022"/></pattern>
  <style>text{font-family:${FONT};font-size:${FS}px}.s{font-size:12px}</style>
</defs>
<rect width="${W}" height="${H}" rx="14" fill="${C.bg}"/>
<rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="10" fill="${C.win}" stroke="#1c2633"/>
<text x="${PAD}" y="${PAD + 4}" fill="${C.green}">diego@pucv<tspan fill="${C.text}">:</tspan><tspan fill="${C.cyan}">~</tspan><tspan fill="${C.text}">$ neofetch</tspan></text>
<g fill="url(#artg)" filter="url(#glow)">
${art.map((r, i) => `<text x="${artX}" y="${PAD + 44 + i * LH}" xml:space="preserve">${esc(r)}</text>`).join("\n")}
</g>
`;

info.forEach((parts, i) => {
  const ts = parts.map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join("");
  svg += `<text x="${infoX}" y="${PAD + 44 + i * LH}" xml:space="preserve">${ts}</text>\n`;
});

// Barra de lenguajes.
let by = PAD + 44 + info.length * LH + 6, bx = infoX, bw = W - infoX - PAD - 10;
svg += `<rect x="${bx}" y="${by}" width="${bw}" height="10" rx="5" fill="#1c2633"/>`;
let acc = 0;
top.forEach(([k, p]) => {
  const w = (bw * p) / 100;
  svg += `<rect x="${bx + acc}" y="${by}" width="${Math.max(w - 2, 1)}" height="10" fill="${LANGC[k] || C.dim}"/>`;
  acc += w;
});
by += 30;
let lx = infoX;
top.forEach(([k, p]) => {
  const label = `${k} ${p.toFixed(1)}%`;
  svg += `<circle cx="${lx + 5}" cy="${by - 4}" r="5" fill="${LANGC[k] || C.dim}"/><text class="s" x="${lx + 15}" y="${by}" fill="${C.text}">${esc(label)}</text>`;
  lx += label.length * 7.4 + 34;
});
// Bloques de color típicos de neofetch.
by += 26;
["#0a0f16", "#ff5f57", C.green, C.amber, "#3178c6", C.violet, C.cyan, C.text].forEach((c, i) => {
  svg += `<rect x="${infoX + i * 34}" y="${by}" width="30" height="16" fill="${c}" stroke="#1c2633"/>`;
});
const stamp = new Date().toISOString().slice(0, 10);
svg += `<text class="s" x="${W - PAD}" y="${H - 26}" text-anchor="end" fill="${C.dim}">actualizado ${stamp} · se regenera solo cada día</text>
<rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="10" fill="url(#scan)"/>
</svg>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg);
console.log(OUT, { repos: repos.length, live, commits: commits.total_count, top, stack });
