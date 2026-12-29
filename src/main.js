const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const conDocker = require('./docker');
const sinDocker = require('./local');
const { validarUrl } = require('./opciones');

const SIN_NADA = 'Docker no está andando y faltan los programas incluidos. Abrí Docker Desktop, o corré "npm run binarios" si armaste la app vos.';

let ventana;
let ocupado = false;
let cancelado = false;
let aceptoSinDocker = false; // se pregunta una vez por sesión

const enviar = (canal, dato) => {
  if (ventana && !ventana.isDestroyed()) ventana.webContents.send(canal, dato);
};
const log = (linea) => enviar('log', linea);
const error = (mensaje) => ({ ok: false, mensaje });
const detener = () => Promise.all([conDocker.detener(), sinDocker.detener()]);

async function hayDocker() {
  enviar('estado', 'Revisando Docker…');
  return conDocker.estaAndando();
}

// Solo pregunta si hay un Docker apagado: quien no lo tiene no elige nada
async function confirmarSinDocker() {
  if (aceptoSinDocker || !(await conDocker.estaInstalado())) return true;
  const { response } = await dialog.showMessageBox(ventana, {
    type: 'warning',
    title: 'Descargar sin Docker',
    message: 'Docker está instalado pero apagado. ¿Descargar igual, sin aislamiento?',
    detail: 'Se van a usar los programas incluidos en la app (yt-dlp, ffmpeg y Deno). '
      + 'Corren con tus permisos, así que podrían acceder a todos tus archivos y no solo a la carpeta elegida.\n\n'
      + 'Si preferís usar Docker, cancelá, abrí Docker Desktop y probá de nuevo.',
    buttons: ['Descargar sin Docker', 'Cancelar'],
    defaultId: 1, cancelId: 1, noLink: true,
  });
  aceptoSinDocker = response === 0;
  return aceptoSinDocker;
}

// Una sola tarea a la vez; siempre devuelve { ok, mensaje }.
async function tarea(fn) {
  if (ocupado) return error('Ya hay una tarea en curso.');
  ocupado = true;
  cancelado = false;
  try { return await fn(); }
  catch (e) { return error(`Error inesperado: ${e.message}`); }
  finally { ocupado = false; }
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
  if (await hayDocker()) {
    enviar('estado', 'Actualizando yt-dlp en Docker…');
    if ((await conDocker.construir(log, true)) !== 0) return error('No se pudo actualizar. El motivo está en el registro.');
    return { ok: true, mensaje: 'yt-dlp quedó actualizado en Docker.' };
  }
  if (!sinDocker.disponible()) return error(SIN_NADA);
  enviar('estado', 'Actualizando el yt-dlp incluido…');
  if ((await sinDocker.actualizar(log)) !== 0) return error('No se pudo actualizar. El motivo está en el registro.');
  return { ok: true, mensaje: 'El yt-dlp incluido quedó actualizado.' };
}));

ipcMain.handle('descargar', (_e, { url, carpeta, subcarpeta }) => tarea(async () => {
  const limpia = validarUrl(url);
  if (!limpia) return error('Ese link no es de YouTube. Copialo de nuevo desde el navegador.');
  if (!fs.existsSync(carpeta)) return error('Esa carpeta ya no existe. Elegí otra.');

  const modo = (await hayDocker()) ? conDocker : sinDocker;
  if (cancelado) return error('Descarga cancelada.');
  if (modo === conDocker) {
    log('Modo: con Docker (aislado).');
    if (!(await conDocker.hayImagen())) {
      enviar('estado', 'Preparando todo por primera vez. Puede tardar varios minutos…');
      const codigo = await conDocker.construir(log);
      if (!cancelado && codigo !== 0) return error('No se pudo preparar la imagen de Docker. El motivo está en el registro.');
    }
  } else {
    if (!sinDocker.disponible()) return error(SIN_NADA);
    if (!(await confirmarSinDocker())) return error('No se descargó nada. Abrí Docker Desktop y probá de nuevo.');
    log('Modo: sin Docker (sin aislamiento).');
  }
  if (cancelado) return error('Descarga cancelada.');

  enviar('estado', 'Leyendo la lista…');
  let nuevos = 0, repetidos = 0, fallidos = 0;
  const codigo = await modo.descargar({ url: limpia, carpeta, subcarpeta: Boolean(subcarpeta) }, (l) => {
    if (l.startsWith('[ExtractAudio] Destination')) nuevos++;
    else if (l.includes('has already been recorded in the archive')) repetidos++;
    else if (l.startsWith('ERROR:')) fallidos++;
    log(l);
  });

  const partes = [`${nuevos} ${nuevos === 1 ? 'tema nuevo' : 'temas nuevos'}`];
  if (repetidos) partes.push(`${repetidos} ya ${repetidos === 1 ? 'estaba' : 'estaban'}`);
  if (fallidos) partes.push(`${fallidos} con error`);
  const resumen = partes.join(', ');
  if (cancelado) return error(`Descarga cancelada: ${resumen}. Si la repetís, sigue donde quedó.`);
  if (codigo !== 0 && nuevos + repetidos === 0) {
    return error('No se pudo descargar nada. El motivo está en el registro.');
  }
  return { ok: fallidos === 0 && codigo === 0, mensaje: `Terminó: ${resumen}.` };
}));

ipcMain.handle('cancelar', async () => {
  cancelado = true;
  await detener();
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
  // Si se cierra la app a mitad de camino, no dejar la descarga andando
  let cerrando = false;
  app.on('before-quit', (e) => {
    if (cerrando || !ocupado) return;
    e.preventDefault();
    cerrando = true;
    cancelado = true;
    detener().finally(() => app.quit());
  });
}
