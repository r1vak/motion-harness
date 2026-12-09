import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

type Scene02Props = {
  readonly brandName: string;
  readonly accent: string;
};

type BuildStep = {
  readonly label: string;
  readonly ms: string;
  readonly triggerAt: number;
};

const BUILD_STEPS: readonly BuildStep[] = [
  {label: 'Compile edge bundle', ms: '84 ms', triggerAt: 6},
  {label: 'Sign TLS wildcard', ms: '41 ms', triggerAt: 28},
  {label: 'Propagate 38 regions', ms: '62 ms', triggerAt: 52},
  {label: 'Warm runtime isolates', ms: '14 ms', triggerAt: 78},
];

type EdgeNode = {
  readonly code: string;
  readonly x: number;
  readonly y: number;
  readonly delay: number;
};

const ORIGIN_SFO = {x: 175, y: 178};

const EDGE_NODES: readonly EdgeNode[] = [
  {code: 'SFO', x: 175, y: 178, delay: 12},
  {code: 'NYC', x: 295, y: 168, delay: 28},
  {code: 'FRA', x: 492, y: 144, delay: 46},
  {code: 'SIN', x: 648, y: 248, delay: 62},
  {code: 'NRT', x: 724, y: 170, delay: 74},
  {code: 'SYD', x: 748, y: 326, delay: 86},
];

// Clean minimalist geometric world grid coordinates for crisp non-cluttered landmass backdrop
const CONTINENT_DOTS: readonly (readonly [number, number])[] = [
  // North America
  [125, 130], [150, 125], [175, 125], [200, 128], [225, 135], [255, 138], [285, 145],
  [140, 152], [165, 152], [190, 152], [215, 152], [240, 155], [268, 158], [295, 168],
  [162, 178], [188, 178], [214, 178], [240, 178], [266, 178],
  [185, 204], [210, 204], [235, 206],
  // South America
  [260, 250], [282, 252], [304, 258],
  [272, 276], [294, 278], [316, 282],
  [280, 304], [300, 306], [286, 330],
  // Europe
  [445, 128], [468, 125], [492, 125], [516, 128],
  [452, 148], [476, 148], [500, 148], [524, 150],
  // Africa
  [458, 194], [482, 194], [508, 196], [532, 200],
  [468, 222], [494, 224], [520, 226],
  [486, 252], [510, 254], [498, 284],
  // Asia
  [552, 132], [580, 132], [610, 134], [640, 136], [670, 142], [700, 148],
  [564, 158], [594, 158], [624, 160], [654, 162], [684, 166], [718, 168],
  [582, 186], [612, 188], [642, 190], [672, 194], [702, 198],
  [615, 218], [642, 222], [666, 228], [648, 248],
  // Australia
  [698, 306], [724, 308], [748, 314], [718, 330], [744, 332],
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const Scene02GlobalEdge: React.FC<Scene02Props> = ({brandName, accent}) => {
  const frame = useCurrentFrame();

  // Fast architectural settle over frames 0..30, then strictly flat so typography has zero shimmer
  const camU = interpolate(frame, [0, 30], [0, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rotX = lerp(9.0, 0, camU);
  const rotY = lerp(-7.0, 0, camU);
  const camScale = lerp(1.05, 1.0, camU);
  const camX = lerp(-24, 0, camU);
  const camY = lerp(16, 0, camU);

  // Global p95 drops from 184 ms -> 14 ms as PoP nodes activate
  const latU = interpolate(frame, [28, 112], [0, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const globalP95 = Math.round(lerp(184, 14, latU));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#06080D',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif',
        color: '#F8FAFC',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        WebkitFontSmoothing: 'antialiased',
        textRendering: 'geometricPrecision',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 74% 62% at 56% 44%, rgba(56,189,248,0.14), transparent 72%)',
        }}
      />

      <div
        style={{
          width: 1580,
          transform:
            frame >= 30
              ? 'none'
              : `perspective(1850px) translate3d(${camX}px, ${camY}px, 0) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${camScale})`,
          transformOrigin: 'center center',
        }}
      >
        <div
          style={{
            backgroundColor: '#0B1018',
            border: '1px solid rgba(255,255,255,0.11)',
            borderRadius: 28,
            padding: '38px 42px',
            boxShadow: '0 44px 120px rgba(0,0,0,0.72)',
          }}
        >
          {/* Header Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 24,
              marginBottom: 28,
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div style={{fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em'}}>
              {brandName} Edge
            </div>
            <div
              style={{
                fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 18,
                color: accent,
                minWidth: 230,
                textAlign: 'right',
              }}
            >
              GLOBAL P95 · {globalP95} MS
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '0.78fr 1.22fr',
              gap: 32,
              alignItems: 'stretch',
            }}
          >
            {/* Left: Real Build Pipeline Cascade */}
            <div
              style={{
                backgroundColor: '#070A10',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 20,
                padding: '30px 28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 24,
              }}
            >
              {BUILD_STEPS.map((step) => {
                const p = interpolate(
                  frame,
                  [step.triggerAt, step.triggerAt + 18],
                  [0, 1],
                  {
                    easing: Easing.bezier(0.16, 1, 0.3, 1),
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  },
                );
                const done = frame >= step.triggerAt + 14;
                return (
                  <div
                    key={step.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '16px 18px',
                      borderRadius: 14,
                      backgroundColor: done ? 'rgba(56,189,248,0.08)' : '#0D121D',
                      border: done
                        ? '1px solid rgba(56,189,248,0.34)'
                        : '1px solid rgba(255,255,255,0.06)',
                      opacity: 0.32 + 0.68 * p,
                      transform: p >= 1 ? 'none' : `translate3d(${(1 - p) * -14}px, 0, 0)`,
                    }}
                  >
                    <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                      <div
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: done ? accent : '#1E293B',
                          color: '#06101B',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 14,
                          fontWeight: 800,
                        }}
                      >
                        {done ? '✓' : ''}
                      </div>
                      <span style={{fontSize: 20, fontWeight: 550, color: '#E2E8F0'}}>
                        {step.label}
                      </span>
                    </div>
                    <span
                      style={{
                        fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                        fontVariantNumeric: 'tabular-nums',
                        fontSize: 16,
                        color: done ? accent : '#64748B',
                      }}
                    >
                      {step.ms}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Right: Global Edge Network SVG Map with Animated Flight Beams */}
            <div
              style={{
                backgroundColor: '#070A10',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 20,
                padding: 24,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <svg viewBox="60 95 760 280" style={{width: '100%', height: 390}}>
                {/* Geometric continent dot matrix */}
                {CONTINENT_DOTS.map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="3.2"
                    fill="rgba(148,163,184,0.22)"
                  />
                ))}

                {/* Animated curved replication beams from SFO */}
                {EDGE_NODES.slice(1).map((node) => {
                  const mx = (ORIGIN_SFO.x + node.x) * 0.5;
                  const my = Math.min(ORIGIN_SFO.y, node.y) - 56;
                  const pathD = `M ${ORIGIN_SFO.x} ${ORIGIN_SFO.y} Q ${mx} ${my} ${node.x} ${node.y}`;
                  const beamU = interpolate(
                    frame,
                    [node.delay - 16, node.delay + 4],
                    [0, 1],
                    {
                      easing: Easing.bezier(0.22, 1, 0.36, 1),
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    },
                  );
                  return (
                    <path
                      key={node.code}
                      d={pathD}
                      fill="none"
                      stroke={accent}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={100}
                      strokeDashoffset={100 * (1 - beamU)}
                      opacity={0.85}
                    />
                  );
                })}

                {/* PoP Region Nodes & Ring Ripples */}
                {EDGE_NODES.map((node) => {
                  const hit = frame >= node.delay;
                  const ringU = interpolate(frame, [node.delay, node.delay + 28], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                  return (
                    <g key={node.code}>
                      {hit && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={8 + ringU * 26}
                          fill="none"
                          stroke={accent}
                          strokeWidth="2"
                          opacity={1 - ringU}
                        />
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={hit ? 7.5 : 5}
                        fill={hit ? '#F8FAFC' : '#334155'}
                        stroke={hit ? accent : 'none'}
                        strokeWidth="3.5"
                      />
                      <text
                        x={node.x + 12}
                        y={node.y + 5}
                        fill={hit ? '#F8FAFC' : '#64748B'}
                        fontSize="14"
                        fontWeight="700"
                        fontFamily="ui-monospace, Menlo, monospace"
                      >
                        {node.code}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
