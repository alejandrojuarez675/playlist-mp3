# Desarrollo

App hecha con Electron. Para correrla desde el código:

    npm install
    npm start

- `src/docker.js`: modo con Docker
- `src/local.js`: modo sin Docker
- `src/opciones.js`: validación del link y opciones de yt-dlp
- `src/proceso.js`: correr y cortar programas externos
- `src/main.js`: proceso principal de Electron
- `src/index.html`, `estilo.css`, `ventana.js`: interfaz
- `docker/Dockerfile`: imagen. Si lo cambiás, subí el número de `IMAGEN` en `src/docker.js`.

## Armar el instalador

- **En GitHub:** Actions → Instalador → Run workflow. Queda como archivo descargable al final de la corrida.
- **En tu PC con Windows**, con [Node.js](https://nodejs.org/) 22 o superior:

      npm install
      npm run binarios     # baja yt-dlp, ffmpeg y Deno, y verifica su SHA-256
      npm run instalador   # deja el Setup en dist/
