# Playlist MP3

Pegás el link de una lista de YouTube y la app te guarda todos los temas en MP3. Para Windows.

### [⬇ Descargar la última versión](https://github.com/alejandrojuarez675/playlist-mp3/releases/latest)

![Ventana de Playlist MP3](docs/captura.png)

## Instalar

1. Entrá a [la última versión](https://github.com/alejandrojuarez675/playlist-mp3/releases/latest) y, en **Assets**, bajá el archivo `Playlist-MP3-Setup`.
2. Abrilo y seguí los pasos.
3. Si aparece "Windows protegió su PC", tocá **Más información → Ejecutar de todas formas**. Sale porque la app no tiene una firma paga.

Necesitás Windows de 64 bits y cerca de 1 GB libre. No hace falta instalar nada más.

## Usar

1. Copiá el link de la lista desde YouTube y pegalo en la app.
2. Elegí dónde guardar la música. Si no tocás nada, va a tu carpeta Música.
3. Tocá **Descargar**.

- **Subcarpeta por lista:** viene activada. Si la desmarcás, todos los temas van juntos a la carpeta elegida.
- **Cancelar:** podés cortar cuando quieras. Si después repetís la lista, sigue donde quedó.
- **Un solo video:** también funciona, pegando su link.

## Preguntas frecuentes

**Me dice que Docker no está andando. ¿Qué hago?**
Si no sabés qué es Docker, elegí **Descargar sin Docker** y listo. Docker es un programa opcional que aísla la descarga del resto de tu PC. Sin él, los programas incluidos en la app corren con los mismos permisos que cualquier otro programa que abrís.

**Dejó de descargar. ¿Cómo lo arreglo?**
Tocá **Actualizar yt-dlp** y probá de nuevo. YouTube cambia seguido, y eso suele resolverlo.

**Algunos temas dieron error.**
Suelen ser videos privados, borrados o bloqueados en tu país. El resto de la lista se descarga igual.

**Borré un tema y no lo vuelve a bajar.**
La app anota lo que ya bajó en `descargados.txt`, dentro de la carpeta que elegiste. Si borrás ese archivo, baja todo de nuevo.

**¿Cómo la desinstalo?**
Desde **Configuración → Aplicaciones**. Tu música no se borra.

**¿No anda y no sabés por qué?**
[Contalo acá](https://github.com/alejandrojuarez675/playlist-mp3/issues) y pegá lo que muestra el recuadro de abajo de la app.

## Uso responsable

Descargá solo contenido propio, de licencia libre o que tengas permiso para bajar. Los términos de YouTube restringen las descargas.

---

Usa [yt-dlp](https://github.com/yt-dlp/yt-dlp), [FFmpeg](https://ffmpeg.org/) y [Deno](https://deno.com/). ¿Querés modificar la app? Mirá [DESARROLLO.md](DESARROLLO.md).
