/* The opening scene of each summary page (lecture-x-y/summary/), one for each week of the course. Used by
   tools/build-course.mjs; the colours and the motion of each are in assets/summary.css (html[data-week="N"]).

   A scene is four drawings:
     left    a low thing at the left           viewBox 220 x 300   (.layer.stool)
     center  the thing the opening grows from  viewBox 200 x 420   (.layer.terminal): it carries the lecture's three
             short lines (course.json "summary.screen") and a light, #led, where the opening's dot appears;
             "led" gives that light's place in the drawing, for assets/summary.js
     right   a tall thing at the right         viewBox 160 x 520   (.layer.lamp)
     decor   what drifts on the wall behind them
   Every week has a scene of its own: add one here (and its colours in summary.css) when a new week starts. */

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const r1 = (n) => Math.round(n * 10) / 10;

/* the three lines, the last with a blinking cursor */
function screenLines(lines, { x, y, dy, fill }) {
  return lines.map((t, i) => `        <text class="screen-text" x="${x}" y="${y + i * dy}" fill="${fill}">${esc(t)}${i === 2 ? '<tspan class="blink">_</tspan>' : ""}</text>`).join("\n");
}
/* the three lines typed one letter at a time (each letter its own tspan, --k its turn) */
function typedLines(lines, { x, y, dy, fill }) {
  let k = 0;
  return lines.map((t, i) => `        <text class="screen-text typed" x="${x}" y="${y + i * dy}" fill="${fill}">${t.split("").map((c) => `<tspan style="--k:${k++}">${esc(c)}</tspan>`).join("")}</text>`).join("\n");
}

/* ---------------------------------------------------------------- week 1: a study (English, words, people) */
function typewriterKeys() {
  const key = (x, y) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#2a2b33" stroke="#fff1d6" stroke-width="1.4"/>`;
  const out = [];
  for (let k = 0; k < 10; k++) out.push(key(46 + 12 * k, 218));
  for (let k = 0; k < 11; k++) out.push(key(40 + 12 * k, 232));
  for (const x of [52, 64, 76, 88, 112, 124, 136, 148]) out.push(key(x, 246));
  return out.join("");
}
function leaf({ a, s, l, w, fill, vein, cls }) {
  /* a long leaf on a stalk, growing from the pot's middle (80, 424), turned by a degrees */
  const top = -s - l;
  return `<g class="sway ${cls}"><g transform="translate(80 424) rotate(${a})">` +
    `<path d="M0 0 V${-s}" stroke="#3f8f4f" stroke-width="4" stroke-linecap="round" fill="none"/>` +
    `<path d="M0 ${-s} C${w} ${r1(-s - l * .22)} ${w * 1.05} ${r1(-s - l * .72)} 0 ${top} C${-w * 1.05} ${r1(-s - l * .72)} ${-w} ${r1(-s - l * .22)} 0 ${-s} Z" fill="${fill}"/>` +
    `<path d="M0 ${-s} V${r1(top + l * .08)}" stroke="${vein}" stroke-width="2.2" stroke-linecap="round" fill="none"/></g></g>`;
}
const W1 = {
  led: [100, 246],
  left: `    <!-- a pile of books with a cup of tea on top -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <ellipse cx="110" cy="295" rx="100" ry="6" fill="rgba(40,25,5,.2)"/>
        <rect x="14" y="246" width="192" height="44" rx="6" fill="#ef6a4c"/>
        <rect x="14" y="246" width="192" height="7" rx="3.5" fill="#ff8b70"/>
        <rect x="32" y="246" width="8" height="44" fill="#ffd977"/><rect x="180" y="246" width="8" height="44" fill="#ffd977"/>
        <rect x="80" y="259" width="60" height="20" rx="3" fill="#ffe9b8"/>
        <rect x="26" y="206" width="170" height="40" rx="6" fill="#fbf1dc"/>
        <rect x="26" y="206" width="170" height="6" rx="3" fill="#fffaf0"/>
        <rect x="42" y="206" width="6" height="40" fill="#1d6a50"/><rect x="174" y="206" width="6" height="40" fill="#1d6a50"/>
        <text x="111" y="234" text-anchor="middle" fill="#1d6a50" style="font: 700 19px var(--serif); letter-spacing: .04em">A–Z</text>
        <rect x="20" y="174" width="180" height="32" rx="5" fill="#2f7fa0"/>
        <rect x="20" y="174" width="180" height="5" rx="2.5" fill="#53a3c4"/>
        <rect x="38" y="174" width="5" height="32" fill="#ffd977"/><rect x="176" y="174" width="5" height="32" fill="#ffd977"/>
        <rect x="38" y="150" width="150" height="24" rx="5" fill="#ffd977"/>
        <rect x="38" y="150" width="150" height="5" rx="2.5" fill="#ffe9a8"/>
        <rect x="56" y="150" width="5" height="24" fill="#ef6a4c"/><rect x="166" y="150" width="5" height="24" fill="#ef6a4c"/>
        <!-- the cup -->
        <path d="M172 118 h6 a13 13 0 0 1 0 26 h-6" fill="none" stroke="#fff4e0" stroke-width="7"/>
        <rect x="128" y="106" width="46" height="44" rx="9" fill="#fff4e0"/>
        <rect x="128" y="124" width="46" height="8" fill="#1d6a50"/>
        <ellipse cx="151" cy="108" rx="19" ry="4" fill="#8a5a33"/>
        <g class="steam" fill="none" stroke="#fff4e0" stroke-width="4" stroke-linecap="round">
          <path style="--s:0" d="M142 96 q-7 -9 0 -18 t0 -18"/>
          <path style="--s:1" d="M156 94 q-7 -9 0 -18 t0 -18"/>
        </g>
      </svg>
    </div>`,
  center: (lines) => `    <!-- a typewriter on a side table, the lecture's lines on its paper; its red key is the dot the scene grows from -->
    <div class="layer terminal" id="terminal" data-depth="7" data-led="100,246" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <defs>
          <linearGradient id="tw-body" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffc94f"/><stop offset="1" stop-color="#e99a1c"/></linearGradient>
          <linearGradient id="tw-wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d79a5c"/><stop offset="1" stop-color="#b47538"/></linearGradient>
        </defs>
        <ellipse cx="100" cy="414" rx="84" ry="6" fill="rgba(40,25,5,.22)"/>
        <!-- the table: splayed legs, a shelf with two books, brass feet -->
        <path d="M36 276 H50 L35 404 H24 Z" fill="#a86a30"/>
        <path d="M150 276 H164 L176 404 H165 Z" fill="#a86a30"/>
        <rect x="38" y="344" width="124" height="8" rx="3" fill="#a86a30"/>
        <rect x="58" y="332" width="66" height="12" rx="2" fill="#ef6a4c"/>
        <rect x="64" y="322" width="56" height="10" rx="2" fill="#fbf1dc"/>
        <rect x="21" y="401" width="16" height="9" rx="2" fill="#e2a83c"/><rect x="163" y="401" width="16" height="9" rx="2" fill="#e2a83c"/>
        <rect x="8" y="262" width="184" height="16" rx="6" fill="url(#tw-wood)"/>
        <rect x="8" y="262" width="184" height="5" rx="2.5" fill="#ecc08a"/>
        <!-- the paper -->
        <rect x="38" y="22" width="124" height="150" rx="3" fill="#fffaf0"/>
        <path d="M148 22 H162 V36 Z" fill="#eadcbd"/>
${typedLines(lines, { x: 52, y: 64, dy: 30, fill: "#2c2620" })}
        <!-- the roller, its knobs and the carriage lever -->
        <rect x="22" y="158" width="156" height="18" rx="9" fill="#2a2b33"/>
        <rect x="26" y="160" width="148" height="5" rx="2.5" fill="#4a4c57"/>
        <circle cx="16" cy="167" r="10" fill="#33343d"/><circle cx="16" cy="167" r="4" fill="#5a5c68"/>
        <circle cx="184" cy="167" r="10" fill="#33343d"/><circle cx="184" cy="167" r="4" fill="#5a5c68"/>
        <path d="M180 156 L193 134" stroke="#d6dbe2" stroke-width="5" stroke-linecap="round"/>
        <circle cx="194" cy="132" r="5" fill="#d6dbe2"/>
        <!-- the body and the keys -->
        <path d="M40 174 H160 Q168 174 170 182 L176 206 H24 L30 182 Q32 174 40 174 Z" fill="#f0ae33"/>
        <rect x="84" y="180" width="32" height="14" rx="4" fill="#2a2b33"/>
        <rect x="89" y="184" width="22" height="6" rx="2" fill="#ef6a4c"/>
        <path d="M24 206 H176 L188 262 H12 Z" fill="url(#tw-body)"/>
        <path d="M24 206 H176 L177 210 H23 Z" fill="#ffd77a"/>
        ${typewriterKeys()}
        <rect x="66" y="253" width="68" height="5" rx="2.5" fill="#2a2b33"/>
        <circle id="led" cx="100" cy="246" r="6.5" fill="#ff6a4d"/>
        <circle cx="98.4" cy="244.4" r="2" fill="#ffc6b8"/>
      </svg>
    </div>`,
  right: `    <!-- a tall plant in a clay pot; its leaves sway -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <ellipse cx="80" cy="512" rx="54" ry="6" fill="rgba(40,25,5,.2)"/>
        ${leaf({ a: -34, s: 70, l: 150, w: 30, fill: "#7cc96b", vein: "#4f9f52", cls: "a" })}
        ${leaf({ a: 30, s: 60, l: 140, w: 28, fill: "#a5d86a", vein: "#74ad49", cls: "b" })}
        ${leaf({ a: -14, s: 130, l: 170, w: 34, fill: "#5fb46a", vein: "#3c8a4a", cls: "c" })}
        ${leaf({ a: 12, s: 110, l: 160, w: 32, fill: "#8fd07a", vein: "#5ea353", cls: "a" })}
        ${leaf({ a: -2, s: 40, l: 120, w: 26, fill: "#b8e07c", vein: "#86b552", cls: "b" })}
        <path d="M38 430 H122 L112 504 Q111 512 103 512 H57 Q49 512 48 504 Z" fill="#d9663a"/>
        <rect x="32" y="418" width="96" height="18" rx="5" fill="#e97c4b"/>
        <rect x="45" y="458" width="70" height="5" rx="2.5" fill="#c2552d"/>
      </svg>
    </div>`,
  decor: `    <!-- letters drifting on the wall -->
    <div class="decor glyphs serif" data-depth="4" aria-hidden="true">
      <span style="--x:7%;--y:34%;--s:64px;--d:0s">A</span><span style="--x:20%;--y:56%;--s:40px;--d:-3s">e</span>
      <span style="--x:33%;--y:40%;--s:34px;--d:-7s">?</span><span style="--x:70%;--y:44%;--s:46px;--d:-2s">&amp;</span>
      <span style="--x:86%;--y:37%;--s:58px;--d:-5s">b</span><span style="--x:92%;--y:58%;--s:36px;--d:-9s">Z</span>
      <span style="--x:12%;--y:70%;--s:30px;--d:-11s">r</span><span style="--x:62%;--y:64%;--s:34px;--d:-6s">“</span>
    </div>`
};

/* ---------------------------------------------------------------- week 2: a hardware lab */
function fanBlades() {
  const out = [];
  for (let k = 0; k < 7; k++) out.push(`<path transform="rotate(${r1(k * 360 / 7)})" d="M-5 -9 Q16 -20 13 -43 Q1 -41 -8 -14 Z"/>`);
  return out.join("");
}
function rackUnits() {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const y = 122 + i * 45;
    out.push(`<rect x="32" y="${y}" width="96" height="37" rx="4" fill="${i % 3 === 1 ? "#cfd6df" : "#e6eaef"}"/>`);
    out.push(`<g fill="#aeb7c3">${[44, 54, 64, 74].map((x) => `<rect x="${x}" y="${y + 9}" width="6" height="19" rx="1.5"/>`).join("")}</g>`);
    out.push(`<circle class="blinky" style="--k:${i}" cx="106" cy="${y + 18.5}" r="3.4" fill="${["#34e39b", "#ffb020", "#5fd4ff"][i % 3]}"/>`);
    out.push(`<circle class="blinky" style="--k:${(i * 5) % 8 + .5}" cx="118" cy="${y + 18.5}" r="3.4" fill="#34e39b"/>`);
  }
  return out.join("\n        ");
}
/* circuit lines on the wall, each with a pulse running along it */
const TRACES = [
  "M0 200 H110 L150 240 V300", "M0 380 H120 L170 430 H300 L340 390 H420", "M0 540 H90 L140 590 H250",
  "M60 750 V660 L110 610 H210 L250 570", "M1600 170 H1500 L1460 210 V290", "M1600 400 H1450 L1400 450 H1270",
  "M1600 570 H1500 L1450 520 H1350 L1310 480", "M1360 750 V670 L1410 620 H1520", "M520 720 H620 L660 680 H760",
  "M880 740 H980 L1020 700 H1110"
];
function traceEnds(d) {
  /* the two ends of a path made of M, H, V and L steps */
  const steps = d.match(/[MHVL][^MHVL]*/g);
  let x = 0, y = 0, first = null;
  for (const s of steps) {
    const n = s.slice(1).trim().split(/[ ,]+/).map(Number);
    if (s[0] === "M" || s[0] === "L") { x = n[0]; y = n[1]; } else if (s[0] === "H") x = n[0]; else y = n[0];
    if (!first) first = [x, y];
  }
  return [first, [x, y]];
}
const W2 = {
  led: [100, 186],
  left: `    <!-- a workshop stool with a toolbox and a screwdriver -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <ellipse cx="110" cy="295" rx="98" ry="6" fill="rgba(0,0,0,.28)"/>
        <g stroke-linecap="round"><path d="M52 186 L36 290" stroke="#c9d0d9" stroke-width="9"/><path d="M168 186 L184 290" stroke="#c9d0d9" stroke-width="9"/><path d="M110 186 V286" stroke="#9aa4b1" stroke-width="9"/></g>
        <rect x="44" y="240" width="132" height="7" rx="3.5" fill="#9aa4b1"/>
        <rect x="22" y="172" width="176" height="18" rx="9" fill="#ffb020"/>
        <rect x="22" y="172" width="176" height="5" rx="2.5" fill="#ffd166"/>
        <path d="M84 98 V80 Q84 72 92 72 H128 Q136 72 136 80 V98" fill="none" stroke="#2a3039" stroke-width="8" stroke-linecap="round"/>
        <rect x="38" y="96" width="144" height="76" rx="8" fill="#e5484d"/>
        <rect x="34" y="96" width="152" height="24" rx="6" fill="#f2575c"/>
        <rect x="34" y="118" width="152" height="5" fill="#c23a3f"/>
        <rect x="58" y="112" width="16" height="16" rx="3" fill="#d9dde3"/><rect x="146" y="112" width="16" height="16" rx="3" fill="#d9dde3"/>
        <rect x="88" y="138" width="44" height="18" rx="3" fill="#ffd9d9"/>
        <g transform="rotate(-7 70 166)"><rect x="28" y="160" width="42" height="12" rx="6" fill="#5fd4ff"/><rect x="34" y="160" width="6" height="12" fill="#3bb4e0"/><rect x="70" y="164" width="54" height="4" rx="2" fill="#d9dde3"/></g>
      </svg>
    </div>`,
  center: (lines) => `    <!-- a computer tower: its screen shows the lecture's lines, its fan spins; its green power light is the dot the scene grows from -->
    <div class="layer terminal" id="terminal" data-depth="7" data-led="100,186" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <defs>
          <linearGradient id="pc-case" x1="0" x2="1"><stop offset="0" stop-color="#f4f6f9"/><stop offset=".72" stop-color="#e2e6ec"/><stop offset="1" stop-color="#c5ccd6"/></linearGradient>
          <linearGradient id="pc-lcd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#152536"/><stop offset="1" stop-color="#0b1520"/></linearGradient>
        </defs>
        <ellipse cx="100" cy="414" rx="82" ry="6" fill="rgba(0,0,0,.3)"/>
        <rect x="38" y="396" width="26" height="14" rx="4" fill="#15181d"/><rect x="136" y="396" width="26" height="14" rx="4" fill="#15181d"/>
        <rect x="26" y="34" width="148" height="368" rx="14" fill="url(#pc-case)"/>
        <rect x="30" y="34" width="140" height="9" rx="4.5" fill="#ffffff"/>
        <rect x="38" y="52" width="124" height="106" rx="10" fill="url(#pc-lcd)"/>
${screenLines(lines, { x: 50, y: 86, dy: 26, fill: "#7fe3ff" })}
        <rect x="38" y="52" width="124" height="20" rx="10" fill="rgba(255,255,255,.05)"/>
        <!-- the power button -->
        <circle cx="100" cy="186" r="15" fill="#d3d9e1"/>
        <circle cx="100" cy="186" r="12" fill="#2a3039"/>
        <circle class="halo" cx="100" cy="186" r="11" fill="rgba(52,227,155,.35)"/>
        <circle id="led" cx="100" cy="186" r="7" fill="#34e39b"/>
        <circle cx="98.3" cy="184.3" r="2" fill="#c9ffe6"/>
        <rect x="58" y="210" width="30" height="8" rx="2" fill="#2a3039"/><rect x="112" y="210" width="30" height="8" rx="2" fill="#2a3039"/>
        <!-- the fan, behind glass -->
        <rect x="40" y="232" width="120" height="120" rx="14" fill="#1a1f27"/>
        <circle cx="100" cy="292" r="50" fill="none" stroke="#5fd4ff" stroke-width="3" opacity=".9"/>
        <circle cx="100" cy="292" r="44" fill="none" stroke="#5fd4ff" stroke-width="1" opacity=".35"/>
        <g class="fan"><g transform="translate(100 292)" fill="#a9b4c4">${fanBlades()}</g></g>
        <circle cx="100" cy="292" r="11" fill="#d3d9e1"/>
        <rect x="40" y="232" width="120" height="30" rx="14" fill="rgba(255,255,255,.06)"/>
        <g stroke="#c3cad4" stroke-width="3" stroke-linecap="round"><line x1="54" y1="368" x2="146" y2="368"/><line x1="54" y1="377" x2="146" y2="377"/><line x1="54" y1="386" x2="146" y2="386"/></g>
      </svg>
    </div>`,
  right: `    <!-- a server rack, its lights blinking -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <ellipse cx="80" cy="512" rx="64" ry="6" fill="rgba(0,0,0,.3)"/>
        <rect x="26" y="494" width="14" height="14" rx="4" fill="#15181d"/><rect x="120" y="494" width="14" height="14" rx="4" fill="#15181d"/>
        <rect x="16" y="96" width="128" height="402" rx="10" fill="#46505f"/>
        <rect x="20" y="96" width="120" height="8" rx="4" fill="#6b778a"/>
        <rect x="26" y="114" width="108" height="376" rx="6" fill="#161a21"/>
        ${rackUnits()}
      </svg>
    </div>`,
  decor: `    <!-- circuit lines on the wall, a pulse running along each -->
    <div class="decor" data-depth="4" aria-hidden="true">
      <svg class="decor-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <g class="traces" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${TRACES.map((d) => `<path d="${d}"/>`).join("")}</g>
        <g class="pads">${TRACES.map((d) => traceEnds(d).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join("")).join("")}</g>
        <g class="pulses" fill="none" stroke-width="4" stroke-linecap="round">${TRACES.map((d, i) => `<path pathLength="100" style="--k:${i}" d="${d}"/>`).join("")}</g>
      </svg>
    </div>`
};

/* ---------------------------------------------------------------- week 3: a desktop (software) */
function gear(cx, cy, ro, ri, teeth) {
  const pts = [];
  for (let k = 0; k < teeth; k++) {
    const a = (k / teeth) * Math.PI * 2, step = Math.PI * 2 / teeth;
    for (const [da, r] of [[-.25, ri], [-.15, ro], [.15, ro], [.25, ri]]) {
      const t = a + da * step;
      pts.push(`${r1(cx + r * Math.sin(t))} ${r1(cy - r * Math.cos(t))}`);
    }
  }
  return `M${pts.join(" L")} Z`;
}
function appGrid() {
  const colors = ["#6b4ff0", "#2ec4a6", "#ffd23f", "#4f8cff", "#ffffff", "#ff7a59", "#2ec4a6", "#6b4ff0", "#ffffff", "#ffd23f", "#4f8cff", "#ff7a59"];
  const out = [];
  colors.forEach((c, i) => {
    const x = 38 + (i % 3) * 30, y = 196 + Math.floor(i / 3) * 36;
    out.push(`<rect x="${x}" y="${y}" width="24" height="24" rx="7" fill="${c}"/>`);
  });
  return out.join("");
}
/* four little windows and five sparkles on the wall */
const WINDOWS = [[70, 330, 170, 110, 0], [250, 630, 130, 84, 1], [1170, 320, 150, 96, 2], [1460, 150, 120, 80, 3]];
const SPARKS = [[120, 240, 1], [1500, 340, .8], [70, 570, .7], [1300, 480, 1], [700, 700, .6]];
const W3 = {
  led: [30, 75],
  left: `    <!-- app icons piled like toy blocks: a gear, a switch and a download arrow -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <ellipse cx="110" cy="295" rx="102" ry="6" fill="rgba(30,10,80,.2)"/>
        <rect x="8" y="186" width="104" height="104" rx="26" fill="#ffd23f"/>
        <g class="gear"><path d="${gear(60, 238, 31, 23, 8)}" fill="#3b2a8f"/><circle cx="60" cy="238" r="10" fill="#ffd23f"/></g>
        <rect x="116" y="198" width="94" height="92" rx="24" fill="#2ec4a6"/>
        <rect x="133" y="231" width="60" height="28" rx="14" fill="#e9fff9"/>
        <circle class="knob" cx="179" cy="245" r="10" fill="#1b8f78"/>
        <g transform="rotate(-7 110 140)">
          <rect x="60" y="92" width="96" height="96" rx="24" fill="#ff7a59"/>
          <path d="M108 112 V150 M93 136 L108 151 L123 136" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="88" y="162" width="40" height="8" rx="4" fill="#fff"/>
        </g>
      </svg>
    </div>`,
  center: (lines) => `    <!-- an app window floating over the floor, the lecture's lines in it; its red close button is the dot the scene grows from -->
    <div class="layer terminal" id="terminal" data-depth="7" data-led="30,75" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <ellipse class="hover-shadow" cx="100" cy="410" rx="64" ry="7" fill="rgba(30,10,80,.24)"/>
        <g class="hover">
          <rect x="16" y="70" width="180" height="204" rx="16" fill="rgba(30,10,80,.28)"/>
          <rect x="8" y="58" width="184" height="204" rx="16" fill="#fffdf8"/>
          <path d="M8 74 Q8 58 24 58 H176 Q192 58 192 74 V92 H8 Z" fill="#eee7fb"/>
          <circle id="led" cx="30" cy="75" r="7" fill="#ff5f57"/>
          <circle cx="52" cy="75" r="7" fill="#ffbd2e"/>
          <circle cx="74" cy="75" r="7" fill="#28c840"/>
          <rect x="104" y="70" width="70" height="10" rx="5" fill="#ddd2f5"/>
${screenLines(lines, { x: 26, y: 126, dy: 26, fill: "#2b1f63" })}
          <rect x="26" y="200" width="148" height="12" rx="6" fill="#ece6f9"/>
          <rect class="prog" x="26" y="200" width="148" height="12" rx="6" fill="#6b4ff0"/>
          <rect x="112" y="226" width="62" height="22" rx="11" fill="#6b4ff0"/>
          <rect x="128" y="235" width="30" height="4" rx="2" fill="#d9d0ff"/>
        </g>
        <g class="pointer"><path d="M150 272 L150 314 L160 304 L168 321 L175 318 L167 301 L181 301 Z" fill="#fff" stroke="#1b1236" stroke-width="3" stroke-linejoin="round"/></g>
      </svg>
    </div>`,
  right: `    <!-- a phone standing on the floor, a badge popping on one of its apps -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <defs><linearGradient id="ph-wall" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffcf5a"/><stop offset="1" stop-color="#ff7a8a"/></linearGradient></defs>
        <ellipse cx="80" cy="512" rx="60" ry="6" fill="rgba(30,10,80,.22)"/>
        <g transform="rotate(4 80 508)">
          <rect x="18" y="146" width="124" height="362" rx="26" fill="#1d1533"/>
          <rect x="26" y="156" width="108" height="342" rx="19" fill="url(#ph-wall)"/>
          <rect x="60" y="164" width="40" height="9" rx="4.5" fill="#1d1533"/>
          ${appGrid()}
          <rect x="34" y="440" width="92" height="40" rx="14" fill="rgba(255,255,255,.4)"/>
          <rect x="44" y="448" width="24" height="24" rx="7" fill="#6b4ff0"/><rect x="92" y="448" width="24" height="24" rx="7" fill="#2ec4a6"/>
          <g class="badge"><circle cx="118" cy="194" r="9" fill="#ff3b30" stroke="#fff" stroke-width="2.5"/></g>
        </g>
      </svg>
    </div>`,
  decor: `    <!-- little windows and sparkles floating on the wall -->
    <div class="decor" data-depth="4" aria-hidden="true">
      <svg class="decor-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        ${WINDOWS.map(([x, y, w, h, k]) => `<g class="fw" style="--k:${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/><path d="M${x} ${y + 26} H${x + w}"/><circle cx="${x + 16}" cy="${y + 13}" r="4.5"/><circle cx="${x + 31}" cy="${y + 13}" r="4.5"/><circle cx="${x + 46}" cy="${y + 13}" r="4.5"/></g>`).join("\n        ")}
        ${SPARKS.map(([x, y, s], k) => `<path class="spark" style="--k:${k}" transform="translate(${x} ${y}) scale(${s})" d="M0 -18 L4 -4 L18 0 L4 4 L0 18 L-4 4 L-18 0 L-4 -4 Z"/>`).join("\n        ")}
      </svg>
    </div>`
};

/* ---------------------------------------------------------------- week 4: the cobalt room (numbers) */
const W4 = {
  led: [100, 258],
  left: `    <!-- a stool with an abacus: counting before computers -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <defs>
          <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e6b77c"/><stop offset="1" stop-color="#c98f52"/></linearGradient>
          <linearGradient id="pinkf" x1="0" x2="1"><stop offset="0" stop-color="#ff9cc0"/><stop offset="1" stop-color="#f27aa6"/></linearGradient>
        </defs>
        <ellipse cx="110" cy="296" rx="96" ry="6" fill="rgba(60,40,10,.18)"/>
        <rect x="38" y="168" width="16" height="126" rx="4" fill="#c58a4c"/>
        <rect x="166" y="168" width="16" height="126" rx="4" fill="#c58a4c"/>
        <rect x="102" y="168" width="16" height="122" rx="4" fill="#b67d42"/>
        <rect x="46" y="236" width="128" height="10" rx="3" fill="#b67d42"/>
        <rect x="18" y="150" width="184" height="22" rx="8" fill="url(#wood)"/>
        <rect x="18" y="150" width="184" height="6" rx="3" fill="#f0c890"/>
        <!-- the abacus -->
        <rect x="36" y="140" width="10" height="12" rx="2" fill="#d9648e"/><rect x="174" y="140" width="10" height="12" rx="2" fill="#d9648e"/>
        <rect x="38" y="30" width="144" height="114" rx="10" fill="none" stroke="url(#pinkf)" stroke-width="12"/>
        <g stroke="#c9b8a6" stroke-width="3"><line x1="44" y1="58" x2="176" y2="58"/><line x1="44" y1="80" x2="176" y2="80"/><line x1="44" y1="102" x2="176" y2="102"/><line x1="44" y1="124" x2="176" y2="124"/></g>
        <g><circle cx="58" cy="58" r="8" fill="#ff4b2b"/><circle cx="76" cy="58" r="8" fill="#ff4b2b"/><circle cx="150" cy="58" r="8" fill="#fff4dc"/><circle cx="166" cy="58" r="8" fill="#fff4dc"/>
          <circle cx="58" cy="80" r="8" fill="#ffd166"/><circle cx="128" cy="80" r="8" fill="#ffd166"/><circle cx="146" cy="80" r="8" fill="#ffd166"/><circle cx="164" cy="80" r="8" fill="#ffd166"/>
          <circle cx="58" cy="102" r="8" fill="#fff4dc"/><circle cx="76" cy="102" r="8" fill="#fff4dc"/><circle cx="94" cy="102" r="8" fill="#fff4dc"/><circle cx="164" cy="102" r="8" fill="#12151f"/>
          <circle cx="58" cy="124" r="8" fill="#12151f"/><circle cx="146" cy="124" r="8" fill="#12151f"/><circle cx="164" cy="124" r="8" fill="#12151f"/></g>
      </svg>
    </div>`,
  center: (lines) => `    <!-- the little computer that stands at the centre; its red light is the dot the scene grows from -->
    <div class="layer terminal" id="terminal" data-depth="7" data-led="100,258" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <defs>
          <linearGradient id="case" x1="0" x2="1"><stop offset="0" stop-color="#f1ead8"/><stop offset=".7" stop-color="#e5dcc6"/><stop offset="1" stop-color="#d3c8ae"/></linearGradient>
          <linearGradient id="glass" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#17303a"/><stop offset="1" stop-color="#0c1a20"/></linearGradient>
        </defs>
        <ellipse cx="100" cy="414" rx="70" ry="6" fill="rgba(40,30,10,.22)"/>
        <!-- legs and red feet -->
        <rect x="72" y="372" width="12" height="38" rx="5" fill="#2b2d36"/><rect x="116" y="372" width="12" height="38" rx="5" fill="#2b2d36"/>
        <ellipse cx="74" cy="410" rx="16" ry="7" fill="#e8331c"/><ellipse cx="126" cy="410" rx="16" ry="7" fill="#e8331c"/>
        <!-- the body -->
        <rect x="52" y="226" width="96" height="152" rx="14" fill="url(#case)"/>
        <rect x="52" y="226" width="96" height="10" rx="5" fill="#f7f1e3"/>
        <g stroke="#cbbfa3" stroke-width="3" stroke-linecap="round"><line x1="66" y1="330" x2="134" y2="330"/><line x1="66" y1="340" x2="134" y2="340"/><line x1="66" y1="350" x2="134" y2="350"/></g>
        <rect x="64" y="288" width="72" height="12" rx="3" fill="#cfc4aa"/>
        <circle id="led" cx="100" cy="258" r="8" fill="#ff4b2b"/>
        <circle cx="97" cy="255" r="2.5" fill="#ffb4a3"/>
        <!-- the neck and the screen -->
        <rect x="88" y="190" width="24" height="40" rx="4" fill="#d7cdb5"/>
        <rect x="14" y="36" width="172" height="160" rx="22" fill="url(#case)"/>
        <rect x="14" y="36" width="172" height="12" rx="6" fill="#f7f1e3"/>
        <rect x="30" y="54" width="140" height="118" rx="12" fill="url(#glass)"/>
${screenLines(lines, { x: 44, y: 92, dy: 28, fill: "#8cf5a8" })}
        <rect x="30" y="54" width="140" height="22" rx="12" fill="rgba(255,255,255,.05)"/>
        <circle cx="166" cy="184" r="4" fill="#9a8f74"/>
      </svg>
    </div>`,
  right: `    <!-- an orange floor lamp -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <ellipse cx="104" cy="512" rx="44" ry="6" fill="rgba(60,30,10,.2)"/>
        <ellipse cx="104" cy="504" rx="38" ry="10" fill="#ff5a1f"/>
        <rect x="66" y="494" width="76" height="10" rx="5" fill="#ff5a1f"/>
        <path d="M104 496 V150 Q104 96 70 84" fill="none" stroke="#ff5a1f" stroke-width="7" stroke-linecap="round"/>
        <g transform="rotate(-28 64 86)"><path d="M36 64 L92 64 L118 128 L10 128 Z" fill="#ff6a2e"/><path d="M36 64 L92 64 L96 74 L32 74 Z" fill="#ff8a55"/><ellipse cx="64" cy="128" rx="54" ry="10" fill="#ffe7a6"/></g>
      </svg>
    </div>`,
  decor: `    <!-- ones and zeros drifting on the wall -->
    <div class="decor glyphs mono" data-depth="4" aria-hidden="true">
      <span style="--x:6%;--y:36%;--s:44px;--d:0s">1</span><span style="--x:18%;--y:58%;--s:30px;--d:-4s">0</span>
      <span style="--x:31%;--y:44%;--s:26px;--d:-8s">1</span><span style="--x:72%;--y:46%;--s:34px;--d:-2s">0</span>
      <span style="--x:88%;--y:37%;--s:42px;--d:-6s">1</span><span style="--x:93%;--y:60%;--s:28px;--d:-10s">0</span>
      <span style="--x:11%;--y:72%;--s:24px;--d:-12s">0</span><span style="--x:63%;--y:66%;--s:26px;--d:-5s">1</span>
    </div>`
};

/* ---------------------------------------------------------------- week 5: the crimson atelier (base arithmetic & algorithms) */
function calcKeys() {
  const rows = [
    [["A", "#e88a38"], ["B", "#e88a38"], ["C", "#e88a38"], ["F", "#d94f3d"]],
    [["7", "#36333d"], ["8", "#36333d"], ["9", "#36333d"], ["+", "#2e7f76"]],
    [["0", "#36333d"], ["1", "#36333d"], ["?", "#c48d29"], ["=", "#ffd166"]]
  ];
  const out = [];
  rows.forEach((row, ri) => {
    row.forEach(([lbl, fill], ci) => {
      const x = 36 + ci * 33, y = 230 + ri * 28;
      const darkText = fill === "#ffd166";
      const glow = (ri === 0 && ci === 3) || (ri === 2 && ci === 3) || (ri === 1 && ci === 3);
      out.push(`<g class="${glow ? "w5-key" : ""}" style="--k:${ri * 4 + ci}">` +
        `<rect x="${x}" y="${y}" width="27" height="21" rx="5" fill="${fill}"/>` +
        `<rect x="${x + 2}" y="${y + 1.5}" width="23" height="3.5" rx="1.7" fill="rgba(255,255,255,.22)"/>` +
        `<text x="${x + 13.5}" y="${y + 14.5}" text-anchor="middle" fill="${darkText ? "#241914" : "#fff6e6"}" style="font:700 10.5px var(--mono)">${lbl}</text></g>`);
    });
  });
  return out.join("\n        ");
}
function dialTicks() {
  const out = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    const rIn = major ? 26 : 29, rOut = 33;
    out.push(`<line x1="${r1(80 + rIn * Math.sin(a))}" y1="${r1(76 - rIn * Math.cos(a))}" x2="${r1(80 + rOut * Math.sin(a))}" y2="${r1(76 - rOut * Math.cos(a))}" stroke="${major ? "#8f252c" : "#b89f82"}" stroke-width="${major ? 2.4 : 1.5}" stroke-linecap="round"/>`);
  }
  return out.join("");
}
const W5_PATHS = [
  "M120 270 H240 V350 H170",
  "M240 350 H360 L410 400 L360 450 L310 400 Z",
  "M410 400 H490 V520 H360",
  "M1480 250 H1340 V340 H1260",
  "M1260 340 L1210 390 L1260 440 L1310 390 Z",
  "M1260 440 V540 H1420"
];
const W5 = {
  led: [100, 204],
  left: `    <!-- a walnut drafting bench with a live animated flowchart blueprint board and brass set-square -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <defs>
          <linearGradient id="w5-oak" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c98e54"/><stop offset="1" stop-color="#9b6130"/></linearGradient>
          <linearGradient id="w5-brass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffe18c"/><stop offset="1" stop-color="#d49b38"/></linearGradient>
        </defs>
        <ellipse cx="110" cy="295" rx="98" ry="6" fill="rgba(45,12,14,.25)"/>
        <!-- walnut trestle bench -->
        <path d="M44 196 H58 L42 290 H30 Z" fill="#6f4120"/>
        <path d="M162 196 H176 L190 290 H178 Z" fill="#6f4120"/>
        <rect x="44" y="246" width="132" height="8" rx="3" fill="#d49b38"/>
        <rect x="28" y="286" width="16" height="7" rx="2" fill="#e5b352"/><rect x="176" y="286" width="16" height="7" rx="2" fill="#e5b352"/>
        <rect x="14" y="182" width="192" height="17" rx="6" fill="url(#w5-oak)"/>
        <rect x="14" y="182" width="192" height="5" rx="2.5" fill="#e6b680"/>
        <!-- upright cream flowchart blueprint slate in brass frame -->
        <rect x="26" y="24" width="146" height="158" rx="11" fill="#d49b38"/>
        <rect x="31" y="29" width="136" height="148" rx="8" fill="#fbf3e4"/>
        <!-- faint blueprint grid -->
        <g stroke="#e8dcc4" stroke-width="1">
          <line x1="31" y1="62" x2="167" y2="62"/><line x1="31" y1="96" x2="167" y2="96"/><line x1="31" y1="130" x2="167" y2="130"/><line x1="31" y1="160" x2="167" y2="160"/>
          <line x1="65" y1="29" x2="65" y2="177"/><line x1="99" y1="29" x2="99" y2="177"/><line x1="133" y1="29" x2="133" y2="177"/>
        </g>
        <!-- flowchart connectors & loop-back -->
        <g fill="none" stroke="#8a745c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M99 60 V74"/>
          <path d="M99 118 V136"/>
          <path d="M126 96 H148 V150 H126"/>
          <path d="M72 96 H52 V50 H66"/>
        </g>
        <!-- START oval -->
        <rect x="68" y="38" width="62" height="22" rx="11" fill="#289e84"/>
        <text x="99" y="52.5" text-anchor="middle" fill="#fffaf0" style="font:700 9.5px var(--mono);letter-spacing:.08em">START</text>
        <!-- decision diamond -->
        <path d="M99 74 L126 96 L99 118 L72 96 Z" fill="#ffd166" stroke="#c48a1c" stroke-width="2"/>
        <text x="99" y="99.5" text-anchor="middle" fill="#3a2410" style="font:700 10px var(--mono)">I&lt;n?</text>
        <!-- process rectangle -->
        <rect x="68" y="136" width="62" height="25" rx="5" fill="#26648e"/>
        <text x="99" y="152" text-anchor="middle" fill="#fffaf0" style="font:700 9.5px var(--mono)">S=S+I</text>
        <!-- animated execution orb tracing the flowchart wires (never obscuring labels) -->
        <circle class="w5-orb" cx="99" cy="67" r="4.8" fill="#e84838" stroke="#fffaf0" stroke-width="1.8"/>
        <!-- brass architect set-square leaning on right -->
        <g transform="translate(148 92)">
          <path d="M8 90 L58 90 L58 14 Z" fill="url(#w5-brass)" opacity=".92" stroke="#9e6d1c" stroke-width="2" stroke-linejoin="round"/>
          <path d="M24 78 L48 78 L48 42 Z" fill="#8f252c" opacity=".55"/>
        </g>
        <!-- red drafting pencil on benchtop -->
        <g transform="rotate(-4 126 178)">
          <rect x="76" y="172" width="76" height="8" rx="3" fill="#e04f3e"/>
          <rect x="142" y="172" width="10" height="8" rx="2" fill="#ffd166"/>
          <path d="M76 172 L66 176 L76 180 Z" fill="#f3d6a4"/>
          <path d="M69 174.8 L66 176 L69 177.2 Z" fill="#2b211f"/>
        </g>
      </svg>
    </div>`,
  center: (lines) => `    <!-- a brass-and-slate scientific logic console on a drafting easel; its golden diamond beacon is the dot the scene grows from -->
    <div class="layer terminal" id="terminal" data-depth="7" data-led="100,204" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <defs>
          <linearGradient id="w5-body" x1="0" x2="1"><stop offset="0" stop-color="#f7efe0"/><stop offset=".75" stop-color="#e8dcc6"/><stop offset="1" stop-color="#d2c2a6"/></linearGradient>
          <linearGradient id="w5-scr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1d262b"/><stop offset="1" stop-color="#11171b"/></linearGradient>
          <linearGradient id="w5-gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffe082"/><stop offset="1" stop-color="#d4962a"/></linearGradient>
        </defs>
        <ellipse cx="100" cy="414" rx="80" ry="6" fill="rgba(45,12,14,.28)"/>
        <!-- wooden & brass pedestal stand -->
        <path d="M46 332 H62 L44 406 H32 Z" fill="#5e341c"/>
        <path d="M138 332 H154 L168 406 H156 Z" fill="#5e341c"/>
        <rect x="46" y="368" width="108" height="8" rx="3" fill="#d4962a"/>
        <rect x="29" y="402" width="18" height="8" rx="2.5" fill="#e5b352"/><rect x="153" y="402" width="18" height="8" rx="2.5" fill="#e5b352"/>
        <!-- main sculpted chassis -->
        <rect x="18" y="32" width="164" height="306" rx="18" fill="url(#w5-body)"/>
        <rect x="22" y="32" width="156" height="10" rx="5" fill="#fffaf0"/>
        <rect x="18" y="328" width="164" height="10" rx="5" fill="#bfa987"/>
        <!-- brass side rails -->
        <rect x="14" y="64" width="6" height="240" rx="3" fill="url(#w5-gold)"/>
        <rect x="180" y="64" width="6" height="240" rx="3" fill="url(#w5-gold)"/>
        <!-- dark logic screen -->
        <rect x="30" y="50" width="140" height="126" rx="12" fill="url(#w5-scr)"/>
        <rect x="30" y="50" width="140" height="22" rx="12" fill="rgba(255,255,255,.05)"/>
        <!-- tiny base indicator bar inside screen header -->
        <text x="39" y="64" fill="#7d95a0" style="font:700 6.8px var(--mono);letter-spacing:.08em">BIN · OCT · DEC · HEX</text>
        <circle cx="160" cy="61.5" r="3" fill="#34e39b"/>
${screenLines(lines, { x: 42, y: 98, dy: 28, fill: "#ffd66b" })}
        <!-- golden diamond beacon (#led: the point the entire scene blooms from) -->
        <path d="M100 184 L120 204 L100 224 L80 204 Z" fill="#2c2420" stroke="url(#w5-gold)" stroke-width="2.5"/>
        <circle class="w5-halo" cx="100" cy="204" r="11" fill="rgba(255,209,102,.38)"/>
        <circle id="led" cx="100" cy="204" r="7" fill="#ffd166"/>
        <circle cx="98.2" cy="202.2" r="2.2" fill="#fff8de"/>
        <!-- subtle brass accents flanking the diamond -->
        <line x1="36" y1="204" x2="70" y2="204" stroke="#c8b391" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="130" y1="204" x2="164" y2="204" stroke="#c8b391" stroke-width="2.5" stroke-linecap="round"/>
        <!-- tactile mechanical hex + logic keypad -->
        ${calcKeys()}
      </svg>
    </div>`,
  right: `    <!-- a tall brass & slate base-converter nixie tower with a sweeping logic dial -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <defs>
          <linearGradient id="w5-tower" x1="0" x2="1"><stop offset="0" stop-color="#362c2b"/><stop offset=".75" stop-color="#261f1f"/><stop offset="1" stop-color="#191415"/></linearGradient>
          <linearGradient id="w5-tube" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a1214"/><stop offset="1" stop-color="#2b1919"/></linearGradient>
        </defs>
        <ellipse cx="80" cy="512" rx="58" ry="6" fill="rgba(45,12,14,.26)"/>
        <!-- brass feet -->
        <rect x="34" y="494" width="18" height="14" rx="4" fill="#d4962a"/><rect x="108" y="494" width="18" height="14" rx="4" fill="#d4962a"/>
        <!-- neck & circular brass logic dial crown -->
        <rect x="70" y="114" width="20" height="20" rx="4" fill="#c98e2a"/>
        <circle cx="80" cy="76" r="44" fill="#e0a93d"/>
        <circle cx="80" cy="76" r="37" fill="#fbf3e4"/>
        ${dialTicks()}
        <g class="w5-hand">
          <line x1="80" y1="76" x2="80" y2="48" stroke="#9e2a2b" stroke-width="3.4" stroke-linecap="round"/>
          <circle cx="80" cy="76" r="5" fill="#2c2120"/>
          <circle cx="80" cy="76" r="2.2" fill="#ffd166"/>
        </g>
        <!-- main slate tower body -->
        <rect x="24" y="130" width="112" height="368" rx="14" fill="url(#w5-tower)"/>
        <rect x="28" y="130" width="104" height="8" rx="4" fill="#544442"/>
        <rect x="24" y="138" width="112" height="3" fill="#d4962a"/>
        <!-- three glowing base-equivalent nixie windows: 1011₂ = 13₈ = 0xB (= 11₁₀) -->
        <rect x="38" y="158" width="84" height="70" rx="10" fill="url(#w5-tube)" stroke="#d4962a" stroke-width="2"/>
        <text x="80" y="175" text-anchor="middle" fill="#a89482" style="font:700 8px var(--mono);letter-spacing:.14em">BASE 2 · BIN</text>
        <text class="w5-nixie" style="--k:0" x="80" y="211" text-anchor="middle" fill="#ffd166">1011₂</text>

        <rect x="38" y="246" width="84" height="70" rx="10" fill="url(#w5-tube)" stroke="#d4962a" stroke-width="2"/>
        <text x="80" y="263" text-anchor="middle" fill="#a89482" style="font:700 8px var(--mono);letter-spacing:.14em">BASE 8 · OCT</text>
        <text class="w5-nixie" style="--k:1" x="80" y="299" text-anchor="middle" fill="#7be8c6">13₈</text>

        <rect x="38" y="334" width="84" height="70" rx="10" fill="url(#w5-tube)" stroke="#d4962a" stroke-width="2"/>
        <text x="80" y="351" text-anchor="middle" fill="#a89482" style="font:700 8px var(--mono);letter-spacing:.14em">BASE 16 · HEX</text>
        <text class="w5-nixie" style="--k:2" x="80" y="387" text-anchor="middle" fill="#ff8f6b">0xB</text>

        <!-- SEQ · SEL · LOOP status jewels -->
        <g>
          <circle class="w5-seq" style="--k:0" cx="54" cy="432" r="6" fill="#34e39b"/>
          <circle class="w5-seq" style="--k:1" cx="80" cy="432" r="6" fill="#ffd166"/>
          <circle class="w5-seq" style="--k:2" cx="106" cy="432" r="6" fill="#ff7a59"/>
        </g>
        <g stroke="#5c4c4a" stroke-width="3" stroke-linecap="round">
          <line x1="46" y1="458" x2="114" y2="458"/><line x1="46" y1="468" x2="114" y2="468"/><line x1="46" y1="478" x2="114" y2="478"/>
        </g>
      </svg>
    </div>`,
  decor: `    <!-- architectural flowchart blueprint paths + drifting math/logic symbols on the crimson wall -->
    <div class="decor" data-depth="4" aria-hidden="true">
      <svg class="decor-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <g class="w5-bp" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="70" y="246" width="100" height="48" rx="24"/>
          <rect x="120" y="500" width="120" height="54" rx="8"/>
          <rect x="1390" y="226" width="110" height="48" rx="24"/>
          <rect x="1350" y="514" width="124" height="54" rx="8"/>
          ${W5_PATHS.map((d) => `<path d="${d}"/>`).join("")}
        </g>
        <g class="w5-pulses" fill="none" stroke-width="4" stroke-linecap="round">
          ${W5_PATHS.map((d, i) => `<path pathLength="100" style="--k:${i}" d="${d}"/>`).join("")}
        </g>
      </svg>
      <div class="glyphs mono">
        <span style="--x:9%;--y:38%;--s:44px;--d:0s">0x</span><span style="--x:21%;--y:60%;--s:34px;--d:-3s">Σ</span>
        <span style="--x:33%;--y:46%;--s:28px;--d:-7s">≤</span><span style="--x:71%;--y:44%;--s:36px;--d:-2s">→</span>
        <span style="--x:86%;--y:36%;--s:42px;--d:-5s">F₁₆</span><span style="--x:92%;--y:62%;--s:30px;--d:-9s">≠</span>
        <span style="--x:13%;--y:72%;--s:26px;--d:-11s">2ⁿ</span><span style="--x:63%;--y:66%;--s:28px;--d:-6s">∞</span>
      </div>
    </div>`
};

/* ---------------------------------------------------------------- week 6: the vault (cybersecurity) */
function pinPad() {
  const out = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = 52 + c * 34, y = 286 + r * 22, k = r * 3 + c;
    out.push(`<g class="w6-pin" style="--k:${k}"><rect x="${x}" y="${y}" width="28" height="17" rx="4" fill="#24333a"/><circle cx="${x + 14}" cy="${y + 8.5}" r="2.6" fill="#9fe7d6"/></g>`);
  }
  return out.join("\n        ");
}
function rivets(xs, ys) {
  const out = [];
  xs.forEach((x) => ys.forEach((y) => out.push(`<circle cx="${x}" cy="${y}" r="2.4" fill="#8d9aa0"/>`)));
  return out.join("");
}
const W6 = {
  led: [100, 232],
  left: `    <!-- a steel safe with a turning dial; a padlock and its key on top -->
    <div class="layer stool" data-depth="14" aria-hidden="true">
      <svg viewBox="0 0 220 300">
        <defs>
          <linearGradient id="w6-steel" x1="0" x2="1"><stop offset="0" stop-color="#c3ccd0"/><stop offset=".6" stop-color="#9aa6ac"/><stop offset="1" stop-color="#7c888e"/></linearGradient>
          <linearGradient id="w6-door" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#d7dee1"/><stop offset="1" stop-color="#a9b4b9"/></linearGradient>
          <linearGradient id="w6-gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#d98a0b"/></linearGradient>
        </defs>
        <ellipse cx="110" cy="295" rx="96" ry="6" fill="rgba(2,20,24,.28)"/>
        <rect x="34" y="282" width="20" height="10" rx="3" fill="#3d4a50"/><rect x="166" y="282" width="20" height="10" rx="3" fill="#3d4a50"/>
        <!-- the safe -->
        <rect x="22" y="112" width="176" height="174" rx="14" fill="url(#w6-steel)"/>
        <rect x="22" y="112" width="176" height="10" rx="5" fill="#dfe6e8"/>
        <rect x="36" y="128" width="148" height="144" rx="10" fill="url(#w6-door)" stroke="#6d797f" stroke-width="2.5"/>
        ${rivets([46, 174], [140, 200, 260])}
        <!-- hinges -->
        <rect x="28" y="146" width="10" height="26" rx="3" fill="#56636a"/><rect x="28" y="228" width="10" height="26" rx="3" fill="#56636a"/>
        <!-- the dial -->
        <circle cx="104" cy="196" r="38" fill="#3b484e"/>
        <g class="w6-dial">
          <circle cx="104" cy="196" r="31" fill="#e9eef0"/>
          ${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r0 = i % 6 === 0 ? 22 : 26; return `<line x1="${r1(104 + r0 * Math.sin(a))}" y1="${r1(196 - r0 * Math.cos(a))}" x2="${r1(104 + 30 * Math.sin(a))}" y2="${r1(196 - 30 * Math.cos(a))}" stroke="#56636a" stroke-width="${i % 6 === 0 ? 2.4 : 1.3}"/>`; }).join("")}
          <circle cx="104" cy="196" r="12" fill="#56636a"/><circle cx="104" cy="196" r="5" fill="#c3ccd0"/>
        </g>
        <path d="M104 152 L99 160 H109 Z" fill="#e07a10"/>
        <!-- the handle -->
        <rect x="154" y="176" width="12" height="40" rx="6" fill="#4b585e"/>
        <circle class="w6-safe-led" cx="160" cy="146" r="4" fill="#34e3b5"/>
        <!-- padlock and key on top -->
        <path d="M66 112 V88 Q66 68 86 68 Q106 68 106 88 V112" fill="none" stroke="#7c888e" stroke-width="9" stroke-linecap="round"/>
        <rect x="54" y="88" width="64" height="26" rx="6" fill="url(#w6-gold)" transform="translate(0 -2)"/>
        <circle cx="86" cy="98" r="5" fill="#5a3407"/><rect x="84" y="99" width="4" height="9" rx="2" fill="#5a3407"/>
        <g transform="rotate(-8 160 104)">
          <circle cx="140" cy="104" r="9" fill="none" stroke="url(#w6-gold)" stroke-width="5"/>
          <rect x="148" y="101.5" width="38" height="5" rx="2.5" fill="#e0a12d"/>
          <rect x="174" y="106" width="5" height="8" rx="1.5" fill="#e0a12d"/><rect x="182" y="106" width="4" height="6" rx="1.5" fill="#e0a12d"/>
        </g>
      </svg>
    </div>`,
  center: (lines) => `    <!-- a security terminal: three lines on its screen, a fingerprint scanner (its light is the dot the scene grows
         from) and a PIN pad -->
    <div class="layer terminal" id="terminal" data-depth="7" data-led="100,232" aria-hidden="true">
      <svg viewBox="0 0 200 420">
        <defs>
          <linearGradient id="w6-body" x1="0" x2="1"><stop offset="0" stop-color="#eef3f4"/><stop offset=".7" stop-color="#d6dfe2"/><stop offset="1" stop-color="#b9c5c9"/></linearGradient>
          <linearGradient id="w6-scr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b2a2f"/><stop offset="1" stop-color="#06181b"/></linearGradient>
          <clipPath id="w6-fp"><circle cx="100" cy="232" r="30"/></clipPath>
        </defs>
        <ellipse cx="100" cy="414" rx="78" ry="6" fill="rgba(2,20,24,.3)"/>
        <!-- the stand -->
        <rect x="88" y="356" width="24" height="46" fill="#5d6b71"/>
        <rect x="46" y="398" width="108" height="12" rx="6" fill="#3d4a50"/>
        <!-- the body: a shield-topped kiosk -->
        <path d="M100 14 L182 40 V340 Q182 358 164 358 H36 Q18 358 18 340 V40 Z" fill="url(#w6-body)"/>
        <path d="M100 14 L182 40 V52 L100 26 L18 52 V40 Z" fill="#fff"/>
        <!-- the screen -->
        <rect x="32" y="56" width="136" height="120" rx="11" fill="url(#w6-scr)"/>
        <path d="M44 72 h12 M44 72 v0" stroke="#ffb703" stroke-width="3" stroke-linecap="round"/>
        <g class="w6-shield-ico"><path d="M150 64 L160 68 V75 Q160 82 150 86 Q140 82 140 75 V68 Z" fill="none" stroke="#34e3b5" stroke-width="2"/><path d="M145.5 75 L149 78.5 L155 72" fill="none" stroke="#34e3b5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>
${screenLines(lines, { x: 44, y: 106, dy: 26, fill: "#9fe7d6" })}
        <!-- the fingerprint scanner (#led: the point the scene grows from) -->
        <circle cx="100" cy="232" r="38" fill="#24333a"/>
        <circle cx="100" cy="232" r="32" fill="#0b2a2f" stroke="#e07a10" stroke-width="2"/>
        <g fill="none" stroke="#ffcf6e" stroke-width="2" stroke-linecap="round" opacity=".9">
          <path d="M84 240 Q84 214 100 214 Q116 214 116 236"/><path d="M89 248 Q88 220 100 220 Q111 220 111 238 Q111 246 107 252"/>
          <path d="M94 254 Q93 228 100 227 Q106 228 106 242"/><path d="M100 234 V250"/><path d="M80 228 Q84 206 100 206 Q118 206 121 226"/>
        </g>
        <g clip-path="url(#w6-fp)"><rect class="w6-scan" x="62" y="200" width="76" height="4" fill="#34e3b5" opacity=".85"/></g>
        <circle class="w6-halo" cx="100" cy="232" r="12" fill="rgba(255,183,3,.35)"/>
        <circle id="led" cx="100" cy="232" r="6" fill="#ffb703"/>
        <!-- the PIN pad -->
        ${pinPad()}
      </svg>
    </div>`,
  right: `    <!-- a tall pole with a security camera that pans, its red light recording, and a shield sign -->
    <div class="layer lamp" data-depth="20" aria-hidden="true">
      <svg viewBox="0 0 160 520">
        <ellipse cx="80" cy="512" rx="52" ry="6" fill="rgba(2,20,24,.28)"/>
        <rect x="48" y="490" width="64" height="20" rx="6" fill="#3d4a50"/>
        <rect x="74" y="96" width="12" height="400" rx="6" fill="#7c888e"/>
        <rect x="74" y="96" width="4" height="400" rx="2" fill="#a9b4b9"/>
        <!-- the shield sign -->
        <path d="M80 236 L116 250 V290 Q116 318 80 334 Q44 318 44 290 V250 Z" fill="#e07a10" stroke="#fff3df" stroke-width="4"/>
        <path d="M64 286 L76 298 L98 272" fill="none" stroke="#fff3df" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- the camera (pans) -->
        <rect x="70" y="84" width="20" height="16" rx="4" fill="#56636a"/>
        <g class="w6-cam">
          <rect x="24" y="52" width="92" height="38" rx="10" fill="#e9eef0" stroke="#7c888e" stroke-width="2.5"/>
          <rect x="16" y="46" width="104" height="10" rx="5" fill="#56636a"/>
          <circle cx="34" cy="71" r="12" fill="#24333a"/><circle cx="34" cy="71" r="6" fill="#0b2a2f"/><circle cx="31" cy="68" r="2" fill="#9fe7d6"/>
          <circle class="w6-rec" cx="104" cy="71" r="4.5" fill="#ff4d4d"/>
          <path class="w6-beam" d="M22 71 L-60 30 L-60 112 Z" fill="rgba(255,207,110,.16)"/>
        </g>
        <g stroke="#56636a" stroke-width="3" stroke-linecap="round"><line x1="60" y1="420" x2="100" y2="420"/><line x1="60" y1="432" x2="100" y2="432"/></g>
      </svg>
    </div>`,
  decor: `    <!-- shields and padlocks on the wall, a radar that sweeps, and hidden-password marks drifting -->
    <div class="decor" data-depth="4" aria-hidden="true">
      <svg class="decor-svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <g class="w6-shields" fill="none" stroke-width="3" stroke-linejoin="round">
          <path d="M180 250 L250 276 V350 Q250 410 180 440 Q110 410 110 350 V276 Z"/>
          <path d="M1420 520 L1470 538 V590 Q1470 632 1420 652 Q1370 632 1370 590 V538 Z"/>
          <path d="M290 560 V530 Q290 500 320 500 Q350 500 350 530 V560 M276 560 H364 V620 H276 Z"/>
          <path d="M1280 250 V226 Q1280 200 1306 200 Q1332 200 1332 226 V250 M1266 250 H1346 V302 H1266 Z"/>
        </g>
        <g class="w6-radar" transform="translate(1440 230)">
          <circle r="90" fill="none"/><circle r="60" fill="none"/><circle r="30" fill="none"/>
          <path class="w6-sweep" d="M0 0 L90 0 A90 90 0 0 0 63.6 -63.6 Z"/>
          <circle class="w6-blip" cx="-34" cy="40" r="5"/>
        </g>
      </svg>
      <div class="glyphs mono">
        <span style="--x:8%;--y:62%;--s:34px;--d:0s">****</span><span style="--x:24%;--y:40%;--s:30px;--d:-3s">#</span>
        <span style="--x:34%;--y:66%;--s:26px;--d:-7s">@</span><span style="--x:70%;--y:42%;--s:32px;--d:-2s">&amp;&amp;</span>
        <span style="--x:82%;--y:64%;--s:28px;--d:-5s">!=</span><span style="--x:62%;--y:30%;--s:26px;--d:-9s">0x</span>
        <span style="--x:16%;--y:24%;--s:28px;--d:-11s">{ }</span><span style="--x:92%;--y:44%;--s:24px;--d:-6s">%</span>
      </div>
    </div>`
};

const SCENES = { 1: W1, 2: W2, 3: W3, 4: W4, 5: W5, 6: W6 };
/* each week gets its own scene; a week without one yet (a new week) borrows an earlier week's until its own is added */
const SCENE_COUNT = Object.keys(SCENES).length;
export const themeOf = (week) => ((week - 1) % SCENE_COUNT + SCENE_COUNT) % SCENE_COUNT + 1;
export function scene(week, lines) {
  const s = SCENES[themeOf(week)];
  return { theme: themeOf(week), decor: s.decor, left: s.left, center: s.center(lines), right: s.right, led: s.led };
}
