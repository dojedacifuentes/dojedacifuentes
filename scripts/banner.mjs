// Genera assets/banner.svg: una terminal que "arranca" y escribe sola.
// Uso: node scripts/banner.mjs
import { writeFileSync } from "node:fs";

const W = 1200;
const FONT = "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,'DejaVu Sans Mono',Menlo,monospace";
const C = {
  bg: "#05080d", win: "#0a0f16", bar: "#111821", green: "#00ff9c", cyan: "#5ccfe6",
  violet: "#c792ea", text: "#d7dae0", dim: "#5c6773", amber: "#ffcc66",
};

// Letras en estilo «ANSI Shadow».
const G = {
  D: ["██████╗ ", "██╔══██╗", "██║  ██║", "██║  ██║", "██████╔╝", "╚═════╝ "],
  I: ["██╗", "██║", "██║", "██║", "██║", "╚═╝"],
  E: ["███████╗", "██╔════╝", "█████╗  ", "██╔══╝  ", "███████╗", "╚══════╝"],
  G: [" ██████╗ ", "██╔════╝ ", "██║  ███╗", "██║   ██║", "╚██████╔╝", " ╚═════╝ "],
  O: [" ██████╗ ", "██╔═══██╗", "██║   ██║", "██║   ██║", "╚██████╔╝", " ╚═════╝ "],
  J: ["     ██╗", "     ██║", "     ██║", "██   ██║", "╚█████╔╝", " ╚════╝ "],
  A: [" █████╗ ", "██╔══██╗", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
  " ": ["   ", "   ", "   ", "   ", "   ", "   "],
};
const word = "DIEGO OJEDA";
const rows = [0, 1, 2, 3, 4, 5].map((r) => [...word].map((ch) => G[ch][r]).join(""));

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const ART_FS = 15, ART_LH = 16;
const artCols = Math.max(...rows.map((r) => r.length));
const artX = Math.round((W - artCols * ART_FS * 0.6) / 2);
const artY = 92;

const FS = 17, LH = 30, CW = FS * 0.6;
const termX = 48;
let y = artY + ART_LH * 6 + 54;

// Cada línea: partes [texto, color], si se "escribe" o aparece de golpe, y cuándo.
const PROMPT = [["diego", C.green], ["@", C.dim], ["pucv", C.green], [":", C.text], ["~", C.cyan], ["$ ", C.text]];
const lines = [
  { parts: [...PROMPT, ["whoami", C.text]], type: true, at: 1.0, dur: 0.5 },
  { parts: [["Diego Ojeda", C.amber], ["  //  ", C.dim], ["Derecho × IA × código", C.text]], at: 1.75 },
  { parts: [...PROMPT, ["cat mision.txt", C.text]], type: true, at: 2.3, dur: 0.7 },
  { parts: [["Construyo cursos, juegos y herramientas para aprender Derecho con inteligencia artificial.", C.text]], at: 3.2 },
  { parts: [...PROMPT, ["ls ~/proyectos --en-vivo", C.text]], type: true, at: 3.75, dur: 0.8 },
  { parts: [["EVA/", C.violet], ["  ", C.text], ["EVA-LAB/", C.violet], ["  ", C.text], ["POTESTAS/", C.cyan], ["  ", C.text], ["LEX-MORTIS/", C.cyan], ["  ", C.text], ["UMBRAL/", C.cyan], ["  ", C.text], ["TALLER-DIAT/", C.cyan], ["  ", C.text], ["GSAIL/", C.cyan], ["  ", C.dim], ["+100 más", C.dim]], at: 4.75 },
];

let body = "";
lines.forEach((ln, i) => {
  const len = ln.parts.reduce((n, [t]) => n + [...t].length, 0);
  const tspans = ln.parts.map(([t, col]) => `<tspan fill="${col}">${esc(t)}</tspan>`).join("");
  const text = `<text x="${termX}" y="${y}" xml:space="preserve">${tspans}</text>`;
  if (ln.type) {
    const promptLen = PROMPT.reduce((n, [t]) => n + t.length, 0);
    const full = Math.ceil(len * CW) + 24;
    const start = Math.ceil(promptLen * CW);
    body += `<clipPath id="c${i}"><rect x="${termX - 4}" y="${y - FS - 4}" height="${LH}" width="0">
      <set attributeName="width" to="${start}" begin="${ln.at}s" fill="freeze"/>
      <animate attributeName="width" from="${start}" to="${full}" begin="${ln.at + 0.25}s" dur="${ln.dur}s" fill="freeze"/>
    </rect></clipPath>
    <g clip-path="url(#c${i})">${text}</g>\n`;
  } else {
    body += `<g opacity="0"><set attributeName="opacity" to="1" begin="${ln.at}s" fill="freeze"/>${text}</g>\n`;
  }
  y += LH;
});

// Prompt final con cursor que parpadea para siempre.
const promptTs = PROMPT.map(([t, col]) => `<tspan fill="${col}">${esc(t)}</tspan>`).join("");
const promptW = PROMPT.reduce((n, [t]) => n + t.length, 0) * CW;
body += `<g opacity="0"><set attributeName="opacity" to="1" begin="5.3s" fill="freeze"/>
  <text x="${termX}" y="${y}" xml:space="preserve">${promptTs}</text>
  <rect x="${termX + promptW + 2}" y="${y - FS + 2}" width="${CW}" height="${FS + 2}" fill="${C.green}">
    <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1s" begin="5.3s" repeatCount="indefinite"/>
  </rect></g>\n`;

const H = y + 40;

const art = rows
  .map((r, i) => `<text x="${artX}" y="${artY + i * ART_LH}" xml:space="preserve">${esc(r)}</text>`)
  .join("\n");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Terminal: diego@pucv ~ whoami — Diego Ojeda, Derecho × IA × código">
<defs>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#ffffff" opacity="0.025"/></pattern>
  <radialGradient id="vig" cx="50%" cy="40%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.55"/></radialGradient>
  <linearGradient id="artg" x1="0" x2="1"><stop offset="0" stop-color="${C.green}"/><stop offset="0.55" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.violet}"/></linearGradient>
  <filter id="glow" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <style>
    text { font-family: ${FONT}; font-size: ${FS}px; }
    .art text { font-size: ${ART_FS}px; }
    .bar text { font-size: 13px; }
  </style>
</defs>
<rect width="${W}" height="${H}" rx="14" fill="${C.bg}"/>
<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="10" fill="${C.win}" stroke="#1c2633"/>
<g class="bar">
  <path d="M14 24a10 10 0 0 1 10-10h${W - 48}a10 10 0 0 1 10 10v20H14z" fill="${C.bar}"/>
  <circle cx="38" cy="30" r="6" fill="#ff5f57"/><circle cx="58" cy="30" r="6" fill="#febc2e"/><circle cx="78" cy="30" r="6" fill="#28c840"/>
  <text x="${W / 2}" y="34" text-anchor="middle" fill="${C.dim}">diego@pucv: ~ — zsh — ${W / 10}×${Math.round(H / 10)}</text>
  <text x="${W - 40}" y="34" text-anchor="end" fill="${C.green}">● en línea</text>
</g>
<g class="art" fill="url(#artg)" filter="url(#glow)" opacity="0">
  <animate attributeName="opacity" values="0;1;0.2;1;0.6;1" keyTimes="0;0.2;0.35;0.55;0.7;1" dur="0.9s" begin="0.1s" fill="freeze"/>
  ${art}
</g>
<text x="${W / 2}" y="${artY + ART_LH * 6 + 14}" text-anchor="middle" fill="${C.dim}" style="font-size:13px" opacity="0">
  <set attributeName="opacity" to="1" begin="0.8s" fill="freeze"/>[ derecho ]──[ inteligencia artificial ]──[ código ]──[ docencia ]
</text>
${body}
<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="10" fill="url(#scan)" pointer-events="none"/>
<rect width="${W}" height="${H}" rx="14" fill="url(#vig)" pointer-events="none"/>
</svg>
`;

writeFileSync(new URL("../assets/banner.svg", import.meta.url), svg);
console.log("assets/banner.svg", W, "x", H);
