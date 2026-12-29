// Modo con Docker: yt-dlp corre aislado y solo ve la carpeta elegida.
const fs = require('node:fs');
const path = require('node:path');
const { correr, cortar } = require('./proceso');
const { argumentos } = require('./opciones');

const IMAGEN = 'playlist-mp3:1';
let construccion = null;
let contenedor = null;

function rutaDocker() {
  const porDefecto = 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe';
  return process.platform === 'win32' && fs.existsSync(porDefecto) ? porDefecto : 'docker';
}

const docker = (args, opciones) => correr(rutaDocker(), args, opciones);
// -1 es que el programa ni siquiera arrancó: Docker no está instalado
const estaInstalado = async () => (await docker(['--version'])) !== -1;
const estaAndando = async () => (await docker(['info'])) === 0;
const hayImagen = async () => (await docker(['image', 'inspect', IMAGEN])) === 0;

async function construir(alLeer, desdeCero = false) {
  const extra = desdeCero ? ['--pull', '--no-cache'] : [];
  const contexto = path.join(__dirname, '..', 'docker');
  try {
    return await docker(['build', '--progress=plain', ...extra, '-t', IMAGEN, contexto],
      { alLeer, alIniciar: (p) => { construccion = p; } });
  } finally { construccion = null; }
}

async function descargar({ url, carpeta, subcarpeta }, alLeer) {
  contenedor = `playlist-mp3-${Date.now()}`;
  try {
    return await docker([
      'run', '--rm', '--init', '--name', contenedor,
      '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
      '-v', `${carpeta}:/musica`, IMAGEN,
      ...argumentos({ url, carpeta: '/musica', archivo: '/musica/descargados.txt', subcarpeta }),
    ], { alLeer });
  } finally { contenedor = null; }
}

async function detener() {
  await cortar(construccion);
  if (contenedor) await docker(['stop', '-t', '5', contenedor]);
}

module.exports = { estaInstalado, estaAndando, hayImagen, construir, descargar, detener };
