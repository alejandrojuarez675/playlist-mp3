const $ = (id) => document.getElementById(id);
const MAX_LINEAS = 3000;
let item = 0, total = 0, titulo = '', ultimaEsPorcentaje = false;

function estado(texto, error = false) {
  $('estado').textContent = texto;
  $('estado').classList.toggle('error', error);
}

function agregar(linea) {
  const log = $('log');
  const abajo = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  // Los porcentajes se pisan entre sí, para no llenar el registro
  const esPorcentaje = /^\[download\]\s+[\d.]+%/.test(linea);
  if (esPorcentaje && ultimaEsPorcentaje) {
    log.lastElementChild.textContent = linea;
  } else {
    const div = document.createElement('div');
    div.textContent = linea;
    if (linea.startsWith('ERROR')) div.className = 'error';
    else if (linea.startsWith('WARNING')) div.className = 'aviso';
    log.append(div);
    if (log.childElementCount > MAX_LINEAS) log.firstElementChild.remove();
  }
  ultimaEsPorcentaje = esPorcentaje;
  if (abajo) log.scrollTop = log.scrollHeight;
}

function avanzar(linea) {
  let m;
  if ((m = linea.match(/^\[download\] Downloading item (\d+) of (\d+)/))) {
    [item, total, titulo] = [Number(m[1]), Number(m[2]), ''];
  } else if ((m = linea.match(/^\[download\] Destination: .*[\\/](.+)\.\w+$/))) {
    titulo = m[1];
    if (!total) item = total = 1; // video suelto
  } else if (!(m = linea.match(/^\[download\]\s+([\d.]+)%/))) {
    return;
  }
  if (!total) return;
  const parcial = /%/.test(m[0]) ? Number(m[1]) / 100 : 0;
  $('barra').value = ((item - 1 + parcial) / total) * 100;
  estado(`Tema ${item} de ${total}${titulo ? `: ${titulo}` : ''}`);
}

function trabajando(si, cancelable = true) {
  for (const id of ['url', 'cambiar', 'subcarpeta', 'descargar', 'actualizar']) $(id).disabled = si;
  $('cancelar').hidden = !(si && cancelable);
  $('cancelar').disabled = false;
}

async function ejecutar(accion, cancelable) {
  $('log').replaceChildren();
  $('barra').value = 0;
  item = total = 0; titulo = ''; ultimaEsPorcentaje = false;
  trabajando(true, cancelable);
  const r = await accion();
  trabajando(false);
  if (r.ok) $('barra').value = 100;
  estado(r.mensaje, !r.ok);
}

window.api.alLog((l) => { agregar(l); avanzar(l); });
window.api.alEstado((t) => estado(t));
window.api.carpetaInicial().then((c) => { $('carpeta').value = c; });

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const url = $('url').value.trim();
  if (!url) { estado('Falta el link de la lista.', true); $('url').focus(); return; }
  ejecutar(() => window.api.descargar({ url, carpeta: $('carpeta').value, subcarpeta: $('subcarpeta').checked }), true);
});
$('cambiar').addEventListener('click', async () => {
  const c = await window.api.elegirCarpeta($('carpeta').value);
  if (c) $('carpeta').value = c;
});
$('abrir').addEventListener('click', () => window.api.abrirCarpeta($('carpeta').value));
$('cancelar').addEventListener('click', () => {
  $('cancelar').disabled = true;
  estado('Cancelando…');
  window.api.cancelar();
});
$('actualizar').addEventListener('click', () => ejecutar(() => window.api.actualizar(), false));
