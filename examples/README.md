# Example slide

`example_HE_7895x3589_0.79um.tif` is a small H&E example for a smoke run of the
one-slide pipeline.

- 7,895 × 3,589 RGB H&E image
- 0.7903 µm/pixel (ImageJ `unit=µm`; `XResolution = 1.265276` pixels/µm)
- Losslessly re-encoded with Adobe Deflate; pixel-identical to the source image
- No patient identifiers are present in the TIFF metadata

Run it after installing the skill, from a clone of this repository:

```bash
/histoviriomics:run examples/example_HE_7895x3589_0.79um.tif
```

In a plugin install, the equivalent path is
`${CLAUDE_PLUGIN_ROOT}/examples/example_HE_7895x3589_0.79um.tif`.

The slide is provided only as a pipeline smoke-test input, not as a clinical
sample or a validated research dataset.
