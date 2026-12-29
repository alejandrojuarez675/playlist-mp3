# Playlist MP3

App de escritorio para Windows que descarga listas de YouTube como MP3, con yt-dlp.

- **Con Docker andando:** descarga dentro de un contenedor que solo ve la carpeta elegida.
- **Sin Docker:** avisa y, si aceptás, usa los programas incluidos en `bin/`. Corren con tus permisos, sin aislamiento.

## Requisitos

- Windows de 64 bits
- Opcional: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) 22 o superior, solo para armar el `.exe`

## Armar y usar

El `.exe` y los binarios no están en el repo. Para armarlo:

    npm install
    npm run binarios     # baja yt-dlp, ffmpeg y Deno, y verifica su SHA-256
    npm run empaquetar

Después abrí `dist/Playlist MP3-win32-x64/Playlist MP3.exe`.
Para llevarla a otra PC, copiá la carpeta completa: el `.exe` no funciona solo.
Sin `npm run binarios`, la app solo funciona con Docker.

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
