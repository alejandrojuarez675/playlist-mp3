const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const d = require('./docker');

let ventana;
let ocupado = false;
let contenedor = null; // nombre del contenedor en curso
let cancelado = false;

const enviar = (canal, dato) => {
  if (ventana && !ventana.isDestroyed()) ventana.webContents.send(canal, dato);
};
const log = (linea) => enviar('log', linea);

async function preparar(desdeCero) {
  enviar('estado', 'Revisando Docker…');
  if (!(await d.estaAndando())) {
    return 'Docker no está andando. Abrí Docker Desktop, esperá a que arranque y probá de nuevo.';
  }
  if (desdeCero || !(await d.hayImagen())) {
    enviar('estado', desdeCero ? 'Actualizando yt-dlp…' : 'Preparando todo por primera vez. Puede tardar varios minutos…');
    if ((await d.construir(log, desdeCero)) !== 0) {
      return 'No se pudo preparar la imagen de Docker. El motivo está en el registro.';
    }
  }
  return null;
}

// Una sola tarea a la vez; siempre devuelve { ok, mensaje }.
async function tarea(fn) {
  if (ocupado) return { ok: false, mensaje: 'Ya hay una tarea en curso.' };
  ocupado = true;
  cancelado = false;
  try { return await fn(); }
  catch (e) { return { ok: false, mensaje: `Error inesperado: ${e.message}` }; }
  finally { ocupado = false; contenedor = null; }
}

ipcMain.handle('carpeta-inicial', () => app.getPath('music'));

ipcMain.handle('elegir-carpeta', async (_e, actual) => {
  const r = await dialog.showOpenDialog(ventana, {
    title: 'Elegí dónde guardar la música',
    defaultPath: actual,
    properties: ['openDirectory', 'createDirectory'],
  });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('abrir-carpeta', async (_e, carpeta) => {
  if (fs.existsSync(carpeta) && fs.statSync(carpeta).isDirectory()) await shell.openPath(carpeta);
});

ipcMain.handle('actualizar', () => tarea(async () => {
  const error = await preparar(true);
  return error ? { ok: false, mensaje: error } : { ok: true, mensaje: 'yt-dlp quedó actualizado.' };
}));

ipcMain.handle('descargar', (_e, { url, carpeta, subcarpeta }) => tarea(async () => {
  const limpia = d.validarUrl(url);
  if (!limpia) return { ok: false, mensaje: 'Ese link no es de YouTube. Copialo de nuevo desde el navegador.' };
  if (!fs.existsSync(carpeta)) return { ok: false, mensaje: 'Esa carpeta ya no existe. Elegí otra.' };

  const error = await preparar(false);
  if (cancelado) return { ok: false, mensaje: 'Descarga cancelada.' };
  if (error) return { ok: false, mensaje: error };

  enviar('estado', 'Leyendo la lista…');
  contenedor = `playlist-mp3-${Date.now()}`;
  let nuevos = 0, repetidos = 0, fallidos = 0;
  const codigo = await d.descargar({ url: limpia, carpeta, nombre: contenedor, subcarpeta: Boolean(subcarpeta) }, (l) => {
    if (l.startsWith('[ExtractAudio] Destination')) nuevos++;
    else if (l.includes('has already been recorded in the archive')) repetidos++;
    else if (l.startsWith('ERROR:')) fallidos++;
    log(l);
  });

  const partes = [`${nuevos} ${nuevos === 1 ? 'tema nuevo' : 'temas nuevos'}`];
  if (repetidos) partes.push(`${repetidos} ya ${repetidos === 1 ? 'estaba' : 'estaban'}`);
  if (fallidos) partes.push(`${fallidos} con error`);
  const resumen = partes.join(', ');
  if (cancelado) return { ok: false, mensaje: `Descarga cancelada: ${resumen}. Si la repetís, sigue donde quedó.` };
  if (codigo !== 0 && nuevos + repetidos === 0) {
    return { ok: false, mensaje: 'No se pudo descargar nada. El motivo está en el registro.' };
  }
  return { ok: fallidos === 0 && codigo === 0, mensaje: `Terminó: ${resumen}.` };
}));

ipcMain.handle('cancelar', async () => {
  cancelado = true;
  d.cortarConstruccion();
  if (contenedor) await d.detener(contenedor);
});

function crearVentana() {
  ventana = new BrowserWindow({
    width: 780, height: 640, minWidth: 560, minHeight: 480,
    title: 'Playlist MP3', autoHideMenuBar: true, backgroundColor: '#f4f5f2',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-navigate', (e) => e.preventDefault());
  ventana.loadFile(path.join(__dirname, 'index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); }
  });
  app.whenReady().then(crearVentana);
  app.on('window-all-closed', () => app.quit());
  // Si se cierra la app a mitad de camino, no dejar el contenedor andando
  app.on('before-quit', (e) => {
    if (!contenedor) return;
    e.preventDefault();
    const nombre = contenedor;
    contenedor = null;
    cancelado = true;
    d.detener(nombre).finally(() => app.quit());
  });
}
