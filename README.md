# Playlist MP3

App de escritorio para Windows que descarga listas de YouTube como MP3, con yt-dlp.

- **Con Docker andando:** descarga dentro de un contenedor que solo ve la carpeta elegida.
- **Sin Docker:** avisa y, si aceptás, usa los programas incluidos en `bin/`. Corren con tus permisos, sin aislamiento.

## Instalar

Bajá `Playlist-MP3-Setup-x.y.z.exe` de [Releases](https://github.com/alejandrojuarez675/playlist-mp3/releases/latest) y abrilo. Necesita Windows de 64 bits; Docker Desktop es opcional.
Se instala solo para tu usuario, sin permisos de administrador, y se desinstala desde Configuración → Aplicaciones.
El instalador no está firmado, así que Windows puede mostrar un aviso: **Más información → Ejecutar de todas formas**.

## Armar el instalador

- **En GitHub:** Actions → Instalador → Run workflow. Queda como archivo descargable al final de la corrida.
- **En tu PC con Windows**, con [Node.js](https://nodejs.org/) 22 o superior:

      npm install
      npm run binarios     # baja yt-dlp, ffmpeg y Deno, y verifica su SHA-256
      npm run instalador   # deja el Setup en dist/

Descargá solo contenido propio, de licencia libre o que tengas permiso para bajar.

## Desarrollar

    npm install
    npm start

- `src/docker.js`: modo con Docker
- `src/local.js`: modo sin Docker
- `src/opciones.js`: validación del link y opciones de yt-dlp
- `src/proceso.js`: correr y cortar programas externos
- `src/main.js`: proceso principal de Electron
- `src/index.html`, `estilo.css`, `ventana.js`: interfaz
- `docker/Dockerfile`: imagen. Si lo cambiás, subí el número de `IMAGEN` en `src/docker.js`.

`descargados.txt`, en la carpeta de destino, anota lo ya bajado para no repetirlo.
