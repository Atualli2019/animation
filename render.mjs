// Gera saida/aviao.mp4: avança a animação quadro a quadro no navegador (Playwright)
// e entrega as imagens ao ffmpeg. Sem áudio.
//
// Uso:
//   npm run render    -> gera o vídeo
//   npm run quadros   -> salva 6 quadros de amostra em saida/ (para conferir o visual)
//   npm run ver       -> abre a animação ao vivo no navegador (prévia)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const pagina = pathToFileURL(path.join(here, 'index.html')).href;
const saida = path.join(here, 'saida');
const arquivo = path.join(saida, 'aviao.mp4');
const chrome = process.env.CHROME_PATH || undefined; // opcional: caminho de um Chrome já instalado

mkdirSync(saida, { recursive: true });

if (process.argv.includes('--ver')) {
  const nav = await chromium.launch({ headless: false, executablePath: chrome });
  const pg = await nav.newPage({ viewport: { width: 1280, height: 720 } });
  await pg.goto(pagina + '?live=1');
  console.log('Prévia aberta. Feche a janela para terminar.');
  await new Promise(r => nav.on('disconnected', r));
  process.exit(0);
}

const nav = await chromium.launch({ executablePath: chrome });
const pg = await nav.newPage({ viewport: { width: 1280, height: 720 } });
pg.on('pageerror', e => { console.error('Erro na página:', e.message); process.exit(1); });
await pg.goto(pagina);
await pg.waitForFunction(() => typeof window.renderAt === 'function');
const { fps, dur } = await pg.evaluate(() => ({ fps: window.FPS, dur: window.DUR }));
// Amostras de desfoque de movimento por quadro: mais = mais suave e mais lento (padrão 6).
const amostras = Number(process.env.AMOSTRAS) || 6;
const quadro = t => pg.evaluate(([t, n]) => {
  window.renderAt(t, n);
  return document.getElementById('c').toDataURL('image/jpeg', 0.92).split(',')[1];
}, [t, amostras]);

if (process.argv.includes('--quadros')) {
  for (const t of [1.0, 3.9, 5.8, 6.8, 8.6, 9.6]) {
    writeFileSync(path.join(saida, `quadro_${t.toFixed(1)}s.jpg`), Buffer.from(await quadro(t), 'base64'));
  }
  await nav.close();
  console.log('Quadros salvos em', saida);
  process.exit(0);
}

const total = Math.round(fps * dur);
const tmp = path.join(saida, 'aviao.tmp.mp4');
const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart', tmp,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const fim = new Promise((ok, erro) => {
  ff.on('error', e => erro(new Error(e.code === 'ENOENT' ? 'ffmpeg não encontrado: instale e deixe no PATH.' : e.message)));
  ff.on('close', c => (c === 0 ? ok() : erro(new Error('ffmpeg terminou com código ' + c))));
});
fim.catch(e => { console.error(e.message); process.exit(1); });

const inicio = Date.now();
for (let i = 0; i < total; i++) {
  const buf = Buffer.from(await quadro(i / fps), 'base64');
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (i % 15 === 0) process.stdout.write(`\rquadro ${i + 1}/${total}`);
}
ff.stdin.end();
await fim;
renameSync(tmp, arquivo);
await nav.close();
console.log(`\rPronto: ${arquivo} (${((Date.now() - inicio) / 1000).toFixed(0)} s)`);
