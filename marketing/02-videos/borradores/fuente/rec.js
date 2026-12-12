// Graba clips verticales 1080x1920 con CDP screencast (viewport 360x640 @3x)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = 'http://localhost:3125';
async function recorder(page, name) {
  const cdp = await page.context().newCDPSession(page);
  const dir = path.join('rec', name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const frames = []; const t0 = Date.now()/1000;
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
  return async () => {
    await page.waitForTimeout(300);
    const tEnd = Date.now()/1000; await cdp.send('Page.stopScreencast'); if (frames.length && frames[0].t > t0) frames[0].t = t0;
    // escribe frames y un concat para ffmpeg con duraciones reales
    let list = '';
    frames.forEach((f, i) => {
      const fn = `f${String(i).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(dir, fn), Buffer.from(f.data, 'base64'));
      const d = i < frames.length - 1 ? Math.max(0.001, frames[i + 1].t - f.t) : Math.max(0.1, tEnd - f.t);
      list += `file '${fn}'\nduration ${d.toFixed(4)}\n`;
    });
    list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    console.log(name, frames.length, 'frames', (frames.at(-1).t - frames[0].t).toFixed(1) + 's');
  };
}
async function rateAll(page, scores, delay) {
  const n = await page.locator('.strip').count();
  for (let i = 0; i < n; i++) {
    await page.evaluate((i) => document.querySelectorAll('.strip')[i].scrollIntoView({ block: 'center', behavior: 'smooth' }), i);
    await page.waitForTimeout(delay);
    const bb = await page.locator('.strip').nth(i).boundingBox();
    const v = scores[i % scores.length];
    // arrastre: de izquierda a la nota, para que se vea la barra llenarse
    const y = bb.y + bb.height / 2;
    await page.mouse.move(bb.x + 4, y); await page.mouse.down();
    for (let k = 1; k <= 6; k++) { await page.mouse.move(bb.x + 4 + (bb.width * (v - 0.25) / 10 - 4) * k / 6, y); await page.waitForTimeout(16); }
    await page.mouse.up();
    await page.waitForTimeout(120);
    if (!(await page.locator('.strip').nth(i).getAttribute('aria-valuenow'))) { const b2 = await page.locator('.strip').nth(i).boundingBox(); await page.mouse.click(b2.x + b2.width * (v - 0.25) / 10, b2.y + b2.height / 2); await page.waitForTimeout(150); }
  }
}
(async () => {
  const which = process.argv[2] || 'all';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: false, locale: 'es-ES' });
  await ctx.addInitScript(() => { try { localStorage.setItem('rela:intro:full', String(Date.now())); } catch {} });
  const p = await ctx.newPage();
  const ALBUM = '851013072';
  const scores = [8.5, 9.5, 7, 10, 6.5, 8, 9, 5.5, 8.5, 7.5, 9, 6, 8, 7, 9.5];

  if (which === 'all' || which === 'album') {
    await p.goto(`${BASE}/album/${ALBUM}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    let stop = await recorder(p, 'a1-cabecera'); await p.waitForTimeout(1800); await stop();
    stop = await recorder(p, 'a2-puntuar'); await rateAll(p, scores, 230); await p.waitForTimeout(900); await stop();
    console.log('progreso', await p.locator('.rp-txt').innerText());
    await p.evaluate(() => document.querySelector('.rate-done')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
    stop = await recorder(p, 'a3-sello'); await p.waitForTimeout(1600); await stop();
    // tarjeta: curva en papel
    await p.click('.rate-done .btn.primary'); await p.waitForTimeout(1500);
    await p.getByRole('button', { name: 'La curva del disco', exact: true }).click();
    await p.getByRole('button', { name: 'Papel', exact: true }).click(); await p.waitForTimeout(1500);
    for (const [c, st, name] of [['La curva del disco', 'Papel', 'curva-papel'], ['Nota de cada canción', 'Oscuro', 'lista-oscuro'], ['Resumen con portada grande', 'Color del disco', 'resumen-color']]) {
      await p.getByRole('button', { name: c, exact: true }).click(); await p.getByRole('button', { name: st, exact: true }).click(); await p.waitForTimeout(1500);
      const d = await p.evaluate(() => document.querySelector('canvas')?.toDataURL('image/png'));
      fs.writeFileSync(`rec/card-${name}.png`, Buffer.from(d.split(',')[1], 'base64'));
    }
    await p.getByRole('button', { name: 'La curva del disco', exact: true }).click(); await p.getByRole('button', { name: 'Papel', exact: true }).click(); await p.waitForTimeout(1200);
    stop = await recorder(p, 'a4-modal'); await p.waitForTimeout(1500); await stop();
  }
  if (which === 'all' || which === 'aux') {
    await p.goto(`${BASE}/quiz/554792`, { waitUntil: 'networkidle' }).catch(()=>{}); await p.waitForTimeout(2000); // Rosalía
    let stop = await recorder(p, 'x1-aux');
    await p.getByRole('button', { name: 'Coger el AUX' }).click();
    for (let r = 0; r < 10; r++) {
      await p.waitForTimeout(1100 + (r % 3) * 250);
      let cands = [];
      for (let w = 0; w < 30 && !cands.length; w++) {
        for (const o of await p.$$('main button')) { const t = (await o.innerText().catch(() => '')).trim(); if (/^[123]\s/.test(t)) cands.push(o); }
        if (!cands.length) await p.waitForTimeout(250);
      }
      if (!cands.length) break;
      await cands[(r * 7) % cands.length].click().catch(() => {});
    }
    await p.getByText(/aciertos/i).first().waitFor({ timeout: 10000 }).catch(() => {}); await p.waitForTimeout(2500); await stop(); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(800); await p.screenshot({ path: 'rec/aux-result.png' });
  }
  if (which === 'all' || which === 'home') {
    await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    let stop = await recorder(p, 'h1-inicio'); await p.waitForTimeout(1500);
    await p.mouse.wheel(0, 700); await p.waitForTimeout(1500); await p.mouse.wheel(0, 900); await p.waitForTimeout(1500); await stop();
    await p.goto(`${BASE}/jugar`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
    stop = await recorder(p, 'j1-jugar'); await p.waitForTimeout(800); await p.mouse.wheel(0, 600); await p.waitForTimeout(1600); await stop();
  }
  await b.close();
})();
