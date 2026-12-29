FROM denoland/deno:bin AS deno

FROM python:3.13-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*
COPY --from=deno /deno /usr/local/bin/deno
RUN pip install --no-cache-dir "yt-dlp[default]"

# Usuario sin privilegios; lo temporal va a /tmp
RUN useradd --uid 1000 app && mkdir /musica && chown app /musica
ENV HOME=/tmp DENO_DIR=/tmp/deno PYTHONUNBUFFERED=1
USER app
WORKDIR /musica
ENTRYPOINT ["yt-dlp"]
