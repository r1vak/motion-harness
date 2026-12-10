# glsl.md — Structural GLSL Shaders Without 2026 Slop

Use this module alongside `CORE_MOTION.md` for custom `ShaderMaterial`, full-screen fragment shaders, or instanced vertex displacement.

## 1. Banlist (Kill the New Shader Slop)
- NO lazy domain-warped FBM rainbow gradients pretending to be "fluid art".
- NO heavy full-screen RGB chromatic aberration smeared over the whole viewport.
- If a prompt asks for "liquid glass" over underlying content, be honest about architecture: true optical refraction requires a **multi-pass FBO backbuffer texture** of the background scene (`uSceneTex`), not a single-pass gradient blob.

## 2. Structural Approaches That Hold Up
- **Signed Distance Fields (SDFs):** Compose crisp geometric primitives (`sdRoundBox`, `sdTorus`, smooth min `smin`) from Inigo Quilez's distance functions, compute surface normals via central differences (`tetrahedron` 4-tap gradient), and shade with Fresnel rim + specular + soft AO.
- **Modular math/noise:** Pull tested helpers from `lygia` (`lygia/generative/snoise`, `lygia/color/palette`) when using a bundler/preprocessor (`glslify` / `vite-plugin-glsl`). In standalone HTML or raw WebGL template strings, inline compact tested noise helpers—never emit raw `#include "lygia/..."` without a preprocessor.
- **Vertex + Surface detail:** Combine clean analytical/SDF macro-forms with micro-ripples or instanced geometry rather than flat 2D UV noise.

## 3. Mandatory GLSL Hygiene
- **Aspect-ratio correction first:**
  ```glsl
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);
  ```
- **Derivative anti-aliasing:** Never use raw `step()` or hard `smoothstep(0.0, 0.001, d)` on SDF edges; use `float aa = fwidth(d); smoothstep(aa, -aa, d);`.
- **Seamless periodic looping:** For looped `t in [0, 1]`, sample 3D/4D noise along a closed circle instead of linear `uTime` drift:
  ```glsl
  float angle = t * 6.2831853;
  vec2 loopPos = vec2(cos(angle), sin(angle)) * radius;
  ```
- **Kill 8-bit banding cleanly:** Inline interleaved gradient noise dithering before final output so dark gradients stay smooth without bitrate-killing video grain:
  ```glsl
  float interleavedGradientNoise(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }
  col += (interleavedGradientNoise(gl_FragCoord.xy) - 0.5) / 255.0;
  ```
