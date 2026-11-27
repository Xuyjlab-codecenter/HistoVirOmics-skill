# Container recipe (true zero-environment path)

The native `bootstrap.sh` can install Python/QuPath/sources/model packages in
user space, but it still assumes a Linux host with `bash`, `git`, `curl`/`wget`
and `tar`. The container is the reproducible "nothing installed" path: it bakes
Python 3.10, torch, QuPath, and the pinned model source checkouts into the
image. Model weights are **not** baked in because their licenses are separate.

## Build

```bash
docker build -f docker/Dockerfile -t histoviriomics:latest .
```

This downloads PyTorch and QuPath at build time and can take a while. The image
is large; use a CUDA-capable base if you need GPU inference.

## Run

```bash
mkdir -p /host/runs
docker run --gpus all --rm -it \
  -v /host/histoviriomics/weights:/data/weights \
  -v /host/slides:/input \
  -v /host/runs:/data/runs \
  -e HF_TOKEN \
  histoviriomics:latest \
  bash -lc 'bootstrap.sh --check --data-dir /data --json && \
    run_slide.sh --slide /input/slide.tif --out /data/runs/one-slide \
      --data-dir /data --profile smoke --resume --json'
```

The entrypoint prints `bootstrap.sh --check` before starting a shell. If
`ready` is false, the missing list names the remaining weights/sources; mount a
valid `/data/weights` cache or accept the licenses and download them.

## Without a GPU

Remove `--gpus all`; torch runs on CPU. ROSIE is the bottleneck; expect a much
longer run. For a CPU-only base, replace the CUDA image with
`python:3.10-slim`, install the same system libraries, and build with
`--build-arg TORCH_INDEX_URL=https://download.pytorch.org/whl/cpu`.

## Notes

- `.svs` is not accepted by Tier A; convert to TIFF first.
- The automatic QuPath bundle is Linux x86_64. On macOS, install QuPath manually
  and pass its path with `HISTOVIRIOMICS_QUPATH`.
- The Dockerfile has not been built in the development environment (no Docker
  daemon); validate it on the target host before distributing the image.
