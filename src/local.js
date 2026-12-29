// Modo sin Docker: usa los programas incluidos en bin/, con los permisos del usuario.
const fs = require('node:fs');
const path = require('node:path');
const { correr, cortar } = require('./proceso');
const { argumentos } = require('./opciones');

const BIN = path.join(__dirname, '..', 'bin');
const ext = process.platform === 'win32' ? '.exe' : '';
const programa = (nombre) => path.join(BIN, nombre + ext);
let proceso = null;

const disponible = () => ['yt-dlp', 'ffmpeg', 'ffprobe', 'deno'].every((n) => fs.existsSync(programa(n)));

async function ytdlp(args, alLeer) {
  try {
    return await correr(programa('yt-dlp'), ['--encoding', 'utf-8', ...args],
      { alLeer, alIniciar: (p) => { proceso = p; } });
  } finally { proceso = null; }
}

const descargar = ({ url, carpeta, subcarpeta }, alLeer) => ytdlp([
  '--no-plugin-dirs',
  '--ffmpeg-location', BIN,
  '--js-runtimes', `deno:${programa('deno')}`,
  ...argumentos({ url, carpeta, archivo: path.join(carpeta, 'descargados.txt'), subcarpeta }),
], alLeer);

const actualizar = (alLeer) => ytdlp(['--ignore-config', '--update'], alLeer);
const detener = () => cortar(proceso);

module.exports = { disponible, descargar, actualizar, detener };
