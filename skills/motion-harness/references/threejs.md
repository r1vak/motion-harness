# threejs.md — Procedural & Parametric 3D in Three.js

Use this module alongside `CORE_MOTION.md` for Three.js / WebGL scenes. Target modern Three.js (`r170+`).

## 1. Pinned API, Import Maps & Color Pipeline (Mandatory)
- Import add-ons from `three/addons/...` (NEVER `three/examples/jsm/` legacy or removed `outputEncoding` / `sRGBEncoding`). In standalone HTML without a bundler, declare a `<script type="importmap">` mapping `"three"` and `"three/addons/"`.
- Always configure physically accurate color and tone mapping:
  - `renderer.outputColorSpace = THREE.SRGBColorSpace;`
  - When rendering directly (no post-processing composer): `renderer.toneMapping = THREE.AgXToneMapping;` and `renderer.toneMappingExposure = 1.05;` (tune `0.9–1.3`).
  - When using `pmndrs/postprocessing` `ToneMappingEffect`: set `renderer.toneMapping = THREE.NoToneMapping;` so the scene is not double tone-mapped.
- For deterministic Playwright capture, pass `{ preserveDrawingBuffer: true }` to `WebGLRenderer` (or call `renderer.render(scene, camera)` synchronously inside `window.renderAt(t)`).
- Clear and dispose geometries, materials, and render targets on teardown.

## 2. Lighting & Studio IBL
- Metals, glass, and `clearcoat` read from **environment reflections**, not bare point lights.
- Build a procedural studio environment via `PMREMGenerator.fromScene()` over custom high-contrast emissive `THREE.MeshBasicMaterial` panels/strips (or `<Lightformer>` inside `@react-three/drei`), rather than bare `RoomEnvironment` defaults or unverified remote `.hdr` URLs.
- Use a deliberate ratio: strong warm/cool key panel + dark negative-fill side + crisp rim edge highlight so silhouettes separate cleanly from the backdrop.

## 3. Camera Optics & Rigging
- Use telephoto framing: **`fov: 28` to `36`** (NEVER leave Three.js default `fov: 75`, which distorts geometry like a cheap webcam).
- Drive camera motion through a smooth `CatmullRomCurve3` or critically damped lookAt target inside `window.renderAt(t)`. Keep angular velocity subtle—let lighting and form breathe.

## 4. Materials, Selective Bloom & Mode Budgets
- **Selective Bloom:** Keep bloom threshold `>= 1.0`. Only intentionally glowing accents set `emissiveIntensity > 1.0` with `toneMapped: false`. Never bloom the whole scene into milky haze.
- **Combine post-passes** with `pmndrs/postprocessing` (`EffectComposer`, `BloomEffect`, `ToneMappingEffect`) instead of stacking unmerged `UnrealBloomPass` + `FilmPass` chains.
- **Respect the budget mode:**
  - **Offline Video Mode (`?export=1` / MP4 target):** `MeshPhysicalMaterial` with `transmission > 0`, higher shadow maps, and multi-sample antialiasing are fair game because `renderAt(t)` steps frame-by-frame.
  - **Interactive 60fps Web Mode:** `transmission > 0` triggers a full extra scene render pass + mipmap blur. Either set `transmissionResolutionScale = 0.5` or replace with fast single-pass Fresnel + custom `roughnessMap` + `envMapIntensity`, and cap `devicePixelRatio` at `Math.min(window.devicePixelRatio, 2)`.
