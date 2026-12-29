// Todo lo que tiene que ver con Docker y yt-dlp, sin nada de interfaz.
const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');
const fs = require('node:fs');
const path = require('node:path');

const IMAGEN = 'playlist-mp3:1';
const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];

function validarUrl(texto) {
  let url;
  try { url = new URL(String(texto).trim()); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || !HOSTS.includes(url.hostname)) return null;
  return url.href;
}

function rutaDocker() {
  const porDefecto = 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe';
  return process.platform === 'win32' && fs.existsSync(porDefecto) ? porDefecto : 'docker';
}

let construccion = null; // proceso de docker build en curso

// Corre docker y entrega la salida línea por línea. Nunca usa una shell.
function docker(args, alLeer = () => {}, alIniciar = () => {}) {
  return new Promise((resolve) => {
    const p = spawn(rutaDocker(), args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    alIniciar(p);
    for (const flujo of [p.stdout, p.stderr]) {
      const dec = new StringDecoder('utf8');
      let resto = '';
      flujo.on('data', (d) => {
        const partes = (resto + dec.write(d)).split(/\r\n|\n|\r/);
        resto = partes.pop();
        partes.filter((l) => l.trim()).forEach(alLeer);
      });
      flujo.on('end', () => { if (resto.trim()) alLeer(resto); });
    }
    p.on('error', () => resolve(-1));
    p.on('close', (codigo) => resolve(codigo));
  });
}

const estaAndando = async () => (await docker(['info'])) === 0;
const hayImagen = async () => (await docker(['image', 'inspect', IMAGEN])) === 0;

function construir(alLeer, desdeCero = false) {
  const extra = desdeCero ? ['--pull', '--no-cache'] : [];
  const contexto = path.join(__dirname, '..', 'docker');
  return docker(['build', '--progress=plain', ...extra, '-t', IMAGEN, contexto], alLeer, (p) => { construccion = p; })
    .finally(() => { construccion = null; });
}

function descargar({ url, carpeta, nombre, subcarpeta }, alLeer) {
  const destino = subcarpeta ? '/musica/%(playlist_title|Sueltos)s' : '/musica';
  return docker([
    'run', '--rm', '--init', '--name', nombre,
    '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
    '-v', `${carpeta}:/musica`,
    IMAGEN,
    '--yes-playlist', '--ignore-errors', '--newline',
    '--extract-audio', '--audio-format', 'mp3', '--audio-quality', '0',
    '--embed-metadata', '--windows-filenames',
    '--download-archive', '/musica/descargados.txt',
    '--output', `${destino}/%(title)s.%(ext)s`,
    '--', url,
  ], alLeer);
}

const cortarConstruccion = () => { if (construccion) construccion.kill(); };
const detener = (nombre) => docker(['stop', '-t', '5', nombre]);

module.exports = { validarUrl, estaAndando, hayImagen, construir, descargar, detener, cortarConstruccion };
