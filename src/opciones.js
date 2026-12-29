// Lo que comparten los dos modos: validación del link y opciones de yt-dlp.
const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];

function validarUrl(texto) {
  let url;
  try { url = new URL(String(texto).trim()); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || !HOSTS.includes(url.hostname)) return null;
  return url.href;
}

// "carpeta" es la ruta tal como la ve yt-dlp: /musica en Docker, la real sin Docker.
function argumentos({ url, carpeta, archivo, subcarpeta }) {
  return [
    '--ignore-config', '--yes-playlist', '--ignore-errors', '--newline',
    '--extract-audio', '--audio-format', 'mp3', '--audio-quality', '0',
    '--embed-metadata', '--windows-filenames',
    '--download-archive', archivo,
    '--paths', `home:${carpeta}`,
    '--output', `${subcarpeta ? '%(playlist_title|Sueltos)s/' : ''}%(title)s.%(ext)s`,
    '--', url,
  ];
}

module.exports = { validarUrl, argumentos };
