// Solo Windows: instala el Setup de dist/, prueba la app instalada y la desinstala.
// Usa una lista local, sin tocar YouTube. Requiere playwright-core.
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');

const dist = path.join(__dirname, '..', 'dist');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (texto) => console.log(`OK  ${texto}`);

async function main() {
  const setup = path.join(dist, fs.readdirSync(dist).find((f) => /Setup.*\.exe$/.test(f)));
  const destino = path.join(os.tmpdir(), 'Playlist Prueba');
  execFileSync(setup, ['/S', `/D=${destino}`], { windowsVerbatimArguments: true });
  const exe = path.join(destino, 'Playlist MP3.exe');
  assert(fs.existsSync(exe), `no quedó instalada en ${destino}`);
  const inicio = path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Playlist MP3.lnk');
  assert(fs.existsSync(inicio), 'falta el acceso directo del menú Inicio');
  ok('se instala y crea el acceso directo');

  // La ventana abre
  const app = await _electron.launch({ executablePath: exe });
  const ventana = await app.firstWindow();
  await ventana.waitForFunction(() => document.getElementById('carpeta').value);
  console.log(`    carpeta por defecto: ${await ventana.inputValue('#carpeta')}`);
  await ventana.screenshot({ path: path.join(dist, 'captura.png') });
  await app.close();
  ok('la app abre');

  // Descarga sin Docker, con los programas instalados
  const instalada = path.join(destino, 'resources', 'app');
  const local = require(path.join(instalada, 'src', 'local.js'));
  assert(local.disponible(), 'faltan programas en bin/');
  const wav = path.join(os.tmpdir(), 'tema.wav');
  execFileSync(path.join(instalada, 'bin', 'ffmpeg.exe'), ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=duration=60', wav]);
  const audio = fs.readFileSync(wav);
  let lento = false;
  const servidor = http.createServer((req, res) => {
    if (req.url === '/lista.xml') {
      const base = `http://localhost:${servidor.address().port}`;
      const items = [1, 2].map((i) => `<item><title>Canción ñandú ${i}</title><link>${base}/tema${i}.wav</link></item>`);
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      return res.end(`<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Mi lista</title>${items.join('')}</channel></rss>`);
    }
    res.writeHead(200, { 'Content-Type': 'audio/x-wav', 'Content-Length': audio.length });
    if (!lento || req.method === 'HEAD') return res.end(req.method === 'HEAD' ? undefined : audio);
    let i = 0;
    const reloj = setInterval(() => { res.write(audio.subarray(i, i += 20000)); if (i >= audio.length) { clearInterval(reloj); res.end(); } }, 200);
    res.on('close', () => clearInterval(reloj));
  });
  await new Promise((r) => servidor.listen(0, r));
  const url = `http://localhost:${servidor.address().port}/lista.xml`;

  const carpeta = path.join(os.tmpdir(), 'Mi Música');
  fs.mkdirSync(carpeta, { recursive: true });
  const lineas = [];
  const bajar = (c, subcarpeta) => local.descargar({ url, carpeta: c, subcarpeta }, (l) => lineas.push(l));
  const codigo = await bajar(carpeta, true);
  if (codigo !== 0) console.log(lineas.join('\n'));
  assert.strictEqual(codigo, 0);
  for (const i of [1, 2]) assert(fs.statSync(path.join(carpeta, 'Mi lista', `Canción ñandú ${i}.mp3`)).size > 10000);
  assert(lineas.some((l) => l.includes('Canción ñandú 1.mp3')), 'el registro no muestra bien los acentos');
  ok('descarga y convierte a MP3, con acentos');

  lineas.length = 0;
  await bajar(carpeta, true);
  assert.strictEqual(lineas.filter((l) => l.includes('already been recorded')).length, 2);
  ok('no repite lo ya bajado');

  // Cancelar corta también los procesos hijos
  lento = true;
  const otra = path.join(os.tmpdir(), 'cancelada');
  fs.mkdirSync(otra, { recursive: true });
  lineas.length = 0;
  const enCurso = bajar(otra, false);
  for (let i = 0; i < 100 && !lineas.some((l) => /^\[download\]\s+[\d.]+%/.test(l)); i++) await esperar(200);
  await local.detener();
  await enCurso;
  await esperar(1000);
  const vivos = spawnSync('tasklist', ['/FI', 'IMAGENAME eq yt-dlp.exe'], { encoding: 'utf8' }).stdout;
  assert(!vivos.includes('yt-dlp.exe'), 'quedó yt-dlp andando después de cancelar');
  ok('cancelar corta la descarga');
  servidor.closeAllConnections();
  servidor.close();

  execFileSync(path.join(destino, 'Uninstall Playlist MP3.exe'), ['/S']);
  for (let i = 0; i < 60 && fs.existsSync(exe); i++) await esperar(1000);
  assert(!fs.existsSync(exe) && !fs.existsSync(inicio), 'la desinstalación dejó la app');
  assert(fs.existsSync(path.join(carpeta, 'Mi lista')), 'la desinstalación borró música');
  ok('se desinstala y deja la música');
}

main().catch((e) => { console.error(e); process.exit(1); });
