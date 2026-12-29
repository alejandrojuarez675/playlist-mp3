# Playlist MP3

App de escritorio para Windows que descarga listas de YouTube como MP3.
La descarga corre con yt-dlp dentro de un contenedor Docker que solo ve la carpeta elegida.

## Requisitos

- Windows de 64 bits
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) 22 o superior, solo para armar el `.exe`

## Usar

El `.exe` no está en el repo. Para armarlo:

    npm install
    npm run empaquetar

Después abrí Docker Desktop y `dist/Playlist MP3-win32-x64/Playlist MP3.exe`.
Para otra ubicación, mové la carpeta completa: el `.exe` no funciona solo.

Descargá solo contenido propio, de licencia libre o que tengas permiso para bajar.

## Desarrollar

    npm install
    npm start            # abre la app
    npm run empaquetar   # regenera dist/

- `src/docker.js`: comandos de Docker y opciones de yt-dlp
- `src/main.js`: proceso principal de Electron
- `src/index.html`, `estilo.css`, `ventana.js`: interfaz
- `docker/Dockerfile`: imagen. Si lo cambiás, subí el número de `IMAGEN` en `src/docker.js`.

`descargados.txt`, en la carpeta de destino, anota lo ya bajado para no repetirlo.
