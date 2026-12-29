// Baja a bin/ los programas para el modo sin Docker, desde sus repos oficiales,
// y compara cada archivo con el SHA-256 que publica el mismo proyecto.
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BIN = path.join(__dirname, '..', 'bin');
const ultima = (repo) => `https://github.com/${repo}/releases/latest/download/`;
const FF = 'ffmpeg-master-latest-win64-gpl-shared.zip';
const DENO = 'deno-x86_64-pc-windows-msvc.zip';

async function traer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} respondió ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

async function verificado(base, archivo, sumas) {
  console.log(`Bajando ${archivo}…`);
  const texto = (await traer(base + sumas)).toString('utf8');
  // Con varias sumas, tomar la línea que termina justo en este archivo
  const linea = texto.split(/\r?\n/).find((l) => l.split(/\s+/).pop().replace(/^\*/, '') === archivo);
  const esperado = (linea || (sumas.startsWith(archivo) ? texto : '')).match(/\b[0-9a-f]{64}\b/i)?.[0].toLowerCase();
  if (!esperado) throw new Error(`No encontré el SHA-256 de ${archivo}`);
  const datos = await traer(base + archivo);
  const real = createHash('sha256').update(datos).digest('hex');
  if (real !== esperado) throw new Error(`El SHA-256 de ${archivo} no coincide. No lo uses.`);
  console.log('  SHA-256 correcto');
  return datos;
}

function descomprimir(datos, destino) {
  fs.mkdirSync(destino, { recursive: true });
  const zip = path.join(destino, 'x.zip');
  fs.writeFileSync(zip, datos);
  if (process.platform === 'win32') {
    execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', destino]);
  } else {
    execFileSync('unzip', ['-q', zip, '-d', destino]);
  }
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'playlist-mp3-'));
  try {
    const ytdlp = await verificado(ultima('yt-dlp/yt-dlp'), 'yt-dlp.exe', 'SHA2-256SUMS');
    descomprimir(await verificado(ultima('denoland/deno'), DENO, `${DENO}.sha256sum`), path.join(tmp, 'deno'));
    descomprimir(await verificado(ultima('yt-dlp/FFmpeg-Builds'), FF, 'checksums.sha256'), path.join(tmp, 'ff'));

    // Recién ahora, con todo verificado, reemplazar bin/
    fs.rmSync(BIN, { recursive: true, force: true });
    fs.mkdirSync(BIN);
    fs.writeFileSync(path.join(BIN, 'yt-dlp.exe'), ytdlp);
    fs.copyFileSync(path.join(tmp, 'deno', 'deno.exe'), path.join(BIN, 'deno.exe'));
    const ff = path.join(tmp, 'ff', FF.replace('.zip', ''));
    for (const f of fs.readdirSync(path.join(ff, 'bin'))) {
      if (f.endsWith('.dll') || f === 'ffmpeg.exe' || f === 'ffprobe.exe') {
        fs.copyFileSync(path.join(ff, 'bin', f), path.join(BIN, f));
      }
    }
    fs.copyFileSync(path.join(ff, 'LICENSE.txt'), path.join(BIN, 'LICENSE-ffmpeg.txt'));
    console.log(`Listo: ${BIN}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(`Error: ${e.message}`); process.exit(1); });
