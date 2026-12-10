#!/usr/bin/env bash
set -euo pipefail

FRAMES_DIR="${1:-frames}"
OUT_MP4="${2:-output_x.mp4}"
FPS="${3:-60}"
SCALE_VF="${4:-}"

if [ -n "${SCALE_VF}" ]; then
  if [[ "${SCALE_VF}" == scale=* && "${SCALE_VF}" != *,* && "${SCALE_VF}" != *out_color_matrix=* ]]; then
    SCALE_VF="${SCALE_VF}:out_color_matrix=bt709"
  fi
  VF_CHAIN="${SCALE_VF},format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"
else
  VF_CHAIN="scale=iw:ih:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"
fi

ffmpeg -y \
  -framerate "${FPS}" \
  -i "${FRAMES_DIR}/frame_%04d.png" \
  -vf "${VF_CHAIN}" \
  -c:v libx264 \
  -profile:v high \
  -crf 15 \
  -pix_fmt yuv420p \
  -colorspace bt709 \
  -color_primaries bt709 \
  -color_trc bt709 \
  -movflags +faststart \
  "${OUT_MP4}"

echo "Encoded ${OUT_MP4} (${FPS}fps, yuv420p, bt709)"
