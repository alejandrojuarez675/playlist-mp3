// Correr y cortar programas externos, siempre sin shell.
const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');

// Entrega la salida línea por línea y resuelve con el código de salida (-1 si no arrancó).
function correr(programa, args, { alLeer = () => {}, alIniciar = () => {} } = {}) {
  return new Promise((resolve) => {
    const p = spawn(programa, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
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

// En Windows hay que cortar también los hijos: yt-dlp.exe lanza otro proceso y ffmpeg.
async function cortar(p) {
  if (!p || p.exitCode !== null || !p.pid) return;
  if (process.platform === 'win32') {
    const raiz = process.env.SystemRoot || 'C:\\Windows';
    await correr(`${raiz}\\System32\\taskkill.exe`, ['/PID', String(p.pid), '/T', '/F']);
  } else {
    p.kill();
  }
}

module.exports = { correr, cortar };
