#!/bin/sh
# From the repo root, with Zig 0.14.1. No libc, JS glue or network imports.
set -eu
"${ZIG:-zig}" cc -target wasm32-freestanding -O3 -ffast-math -fno-builtin -nostdlib \
  -Wl,--no-entry -Wl,--export=draw -Wl,--export=upload -Wl,--export=available -Wl,--export=capacity \
  -Wl,--export=vertex_ptr -Wl,--export=index_ptr -Wl,--export=pixel_ptr -Wl,--export=texture_ptr -Wl,--export-memory -s \
  tools/boards/raster.c -o boards/raster.wasm
