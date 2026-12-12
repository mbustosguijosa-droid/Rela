// Genera rótulos PNG transparentes 1080x1920 con la estética fanzine de Rela (Fraunces + DM Mono, cinta, tinta plana)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = 'ov';
fs.mkdirSync(OUT, { recursive: true });

const NOTE = `<svg viewBox="0 0 34 34" width="150" height="150"><path d="M21.6 4.2c0 4.6 7.2 6.1 7.2 12.2 0 1.6-.5 3-1.3 4.1" fill="none" stroke="#1b1814" stroke-width="2.6" stroke-linecap="round"/><path d="M21.6 23.4V4.2" stroke="#1b1814" stroke-width="2.6" stroke-linecap="round"/><circle cx="13.6" cy="23.4" r="8.4" fill="#ff6a3d" stroke="#1b1814" stroke-width="2.2"/><circle cx="13.6" cy="23.4" r="5.2" fill="none" stroke="#1b1814" stroke-opacity=".35" stroke-width=".8"/><circle cx="13.6" cy="23.4" r="2.6" fill="#1b1814"/><circle cx="13.6" cy="23.4" r=".9" fill="#ff6a3d"/></svg>`;

const CSS = `
@font-face{font-family:F;font-weight:400 900;src:url(/fonts/Fraunces-latin-f5644c.woff2) format('woff2');}
@font-face{font-family:F;font-weight:400 900;src:url(/fonts/Fraunces-latin-ext-adc6e6.woff2) format('woff2');unicode-range:U+0100-024F;}
@font-face{font-family:M;src:url(/fonts/DMMono-latin-6d9330.woff2) format('woff2');}
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden}
.box{position:absolute;left:70px;right:70px;}
.label{display:inline-block;background:#f6efe0;color:#1b1814;border:5px solid #1b1814;box-shadow:14px 14px 0 #1b1814;padding:34px 44px 40px;font-family:F;font-weight:900;font-size:86px;line-height:1.02;letter-spacing:-1px;position:relative;transform:rotate(-1.6deg)}
.label.hot{background:#ff6a3d;color:#fff8ee}
.label.ink{background:#1b1814;color:#f6efe0;box-shadow:14px 14px 0 #ff6a3d}
.label .small{display:block;font-family:M;font-weight:400;font-size:38px;letter-spacing:2px;margin-top:18px;text-transform:uppercase}
.tape{position:absolute;top:-34px;left:50%;width:200px;height:56px;margin-left:-100px;background:rgba(240,214,150,.86);transform:rotate(3deg);box-shadow:0 2px 0 rgba(0,0,0,.08)}
.chip{display:inline-block;font-family:M;font-size:42px;letter-spacing:3px;text-transform:uppercase;background:#1b1814;color:#f6efe0;padding:16px 26px;transform:rotate(1.2deg)}
.full{position:absolute;inset:0;background:#f2ecdf;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.full::after{content:"";position:absolute;inset:0;opacity:.18;background-image:radial-gradient(#1b1814 1px,transparent 1.2px);background-size:7px 7px;mix-blend-mode:multiply}
.brand{font-family:F;font-weight:900;font-size:150px;color:#1b1814;display:flex;align-items:center;gap:20px;letter-spacing:-3px}
.url{font-family:M;font-size:46px;color:#1b1814;border:5px solid #1b1814;padding:18px 30px;margin-top:40px;background:#fff8ee;box-shadow:10px 10px 0 #ff6a3d}
.claim{font-family:F;font-weight:800;font-size:78px;line-height:1.05;color:#1b1814;margin:0 80px 26px}
.claim em{font-style:italic;color:#ff6a3d}
.note{font-family:M;font-size:30px;color:#5a5249;margin-top:60px;letter-spacing:1px}
`;

const ovs = {
  // Vídeo 1: la canción floja
  'v1-hook': `<div class="box" style="top:300px"><div class="label"><span class="tape"></span>Tu disco favorito<br>tiene una canción floja.<span class="small">Demuéstralo ↓</span></div></div>`,
  'v1-paso1': `<div class="box" style="top:1380px"><div class="chip">Nota a cada canción · 1 a 10</div></div>`,
  'v1-paso2': `<div class="box" style="top:300px"><div class="label hot"><span class="tape"></span>La media del disco<br>sale sola.</div></div>`,
  'v1-paso3': `<div class="box" style="top:120px"><div class="label ink">Y tu curva,<br>lista para stories.</div></div>`,
  // Vídeo 2: debate
  'v2-hook': `<div class="box" style="top:150px"><div class="label hot" style="font-size:66px"><span class="tape"></span>Puntué LUX canción a canción.<br>La 8 os va a doler.</div></div>`,
  'v2-cta': `<div class="box" style="top:150px"><div class="label" style="font-size:66px"><span class="tape"></span>¿Cuál le bajas tú?<span class="small">Pon tu nota en Rela · gratis</span></div></div>`,
  // Vídeo 3: AUX
  'v3-hook': `<div class="box" style="top:1250px"><div class="label hot"><span class="tape"></span>5 segundos.<br>3 opciones.<span class="small">¿Te sabes a Rosalía?</span></div></div>`,
  'v3-mid': `<div class="box" style="top:150px"><div class="chip">10 rondas · contra el reloj</div></div>`,
  'v3-cta': `<div class="box" style="top:1250px"><div class="label ink"><span class="tape"></span>Reta a quien<br>presume de oído.</div></div>`,
};
const fulls = {
  'fin': `<div class="full"><div class="brand">${NOTE}rela</div><div class="claim">Puntúa tus discos<br><em>canción a canción.</em></div><div class="url">rela-pink.vercel.app</div><div class="note">Gratis · en español · sin instalar nada</div></div>`,
  'fin-aux': `<div class="full"><div class="brand">${NOTE}rela</div><div class="claim">AUX Battle<br><em>gratis, con cualquier artista.</em></div><div class="url">rela-pink.vercel.app</div><div class="note">Sube el volumen: en la web suena</div></div>`,
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://localhost:3125/robots.txt');
  for (const [name, html] of Object.entries({ ...ovs, ...fulls })) {
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${OUT}/${name}.png`, omitBackground: !(name in fulls) });
  }
  await b.close();
  console.log('ok');
})();
