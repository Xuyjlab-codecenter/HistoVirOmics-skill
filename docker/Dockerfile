# HistoVirOmics Tier A runtime container.
#
# Build:
#   docker build -f docker/Dockerfile -t histoviriomics:latest .
#
# Run (weights and slide are mounted, not baked):
#   docker run --gpus all --rm -it \
#     -v /host/histoviriomics/weights:/data/weights \
#     -v /host/slides:/input \
#     -v /host/runs:/data/runs \
#     histoviriomics:latest \
#     bash -lc 'bootstrap.sh --check --data-dir /data --json && \
#       run_slide.sh --slide /input/slide.tif --out /data/runs/one-slide \
#         --data-dir /data --profile smoke --resume --json'
#
# Model weights retain their original licenses and are never baked into this
# image. Gated ROSIE/GigaPath weights need HF_TOKEN and license acceptance.

FROM nvidia/cuda:12.1.1-cudnn8-runtime-ubuntu22.04

ARG TORCH_INDEX_URL=https://download.pytorch.org/whl/cu121

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    HISTOVIRIOMICS_DATA=/data \
    HISTOVIRIOMICS_TORCH_INDEX_URL=$TORCH_INDEX_URL \
    PATH=/opt/histoviriomics/skills/run/scripts:$PATH

RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 python3-venv python3-pip \
      git curl ca-certificates xz-utils tar \
      libgl1 libglib2.0-0 libgomp1 \
      libxext6 libxrender1 libsm6 libice6 libxtst6 libxi6 \
      libxkbcommon0 libdbus-1-3 libfontconfig1 libgtk-3-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/histoviriomics
COPY . /opt/histoviriomics

# Build the core + model venvs, pinned Tier A sources, and portable QuPath.
# Model weights are deliberately excluded; mount /data/weights at runtime.
RUN bash /opt/histoviriomics/skills/run/scripts/bootstrap.sh \
      --install --with-all --data-dir /data --profile smoke --json \
    && bash /opt/histoviriomics/skills/run/scripts/bootstrap.sh \
      --check --data-dir /data --json

RUN mkdir -p /data/runs /data/logs /input

ENTRYPOINT ["/opt/histoviriomics/docker/entrypoint.sh"]
CMD ["bash"]
