# motion-2d.md — 2D Motion, Typography & UI Choreography

Use this module alongside `CORE_MOTION.md` for DOM, SVG, Canvas 2D, GSAP, or Remotion scenes.

## 1. Stack Discipline (Pick One Engine)
- **Remotion (React):** Drive every property purely from `useCurrentFrame()` + `interpolate()` / `spring()`. NEVER run `requestAnimationFrame` or unpaused GSAP tickers inside Remotion components.
- **GSAP + DOM/SVG/Canvas:** Build one master timeline in paused mode (`const tl = gsap.timeline({ paused: true })`), then seek deterministically inside `window.renderAt(t)` via `tl.progress(t)`.

## 2. Easing & Physics
- **Asymmetric timing:** Enter fast, settle with long deceleration (`expo.out`, `power4.out`, or `cubic-bezier(0.22, 1, 0.36, 1)`). Exit ~30–40% faster than entrance (`power2.in`).
- **Springs are surgical, not global:** Use spring overshoot only on a single focal hero element or tactile micro-interaction (badge, toggle, cursor snap). Putting elastic/spring curves on every card turns motion into 2015 jelly.
- **Scale & transforms only:** Animate `transform` (`translate3d`, `scale`, `rotate`), `opacity`, and `clip-path`. Avoid animating `top`, `left`, `width`, `height`, or layout-thrashing blur radii per frame.

## 3. Choreography & Stagger
- **Overlap, never sequentially wait:** Start the next element at **30–50% overlap** before the previous element finishes settling (`stagger: 0.04–0.08` normalized, or `35–65ms` per item).
- **Optical reveals:** Prefer directional `clip-path: inset(...)` masks and masked line-up reveals (`translateY(105%)` inside `overflow: hidden`) over generic opacity fades.
- **Max 2–3 simultaneous motion groups:** Background ambient shift + 1 primary focal transformation + 1 supporting micro-detail.

## 4. Typography & UI Density
- Max **2 font weights** per frame (e.g., `600/700` display + `400/500` mono/body) and **1 accent color** over neutral canvas (`#0B0E14` dark slate or `#F7F6F2` warm off-white—never pure `#000`/`#FFF`).
-Tabular numbers (`font-variant-numeric: tabular-nums`) are mandatory on every animated counter so digits never jitter horizontally.
- Give the eye an anchor: hold key numbers/claims steady for at least `0.20` of normalized loop time.
