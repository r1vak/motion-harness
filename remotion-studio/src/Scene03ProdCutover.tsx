import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

type Scene03Props = {
  readonly accent: string;
};

type TraceRow = {
  readonly route: string;
  readonly region: string;
  readonly ms: number;
  readonly startRatio: number;
  readonly triggerAt: number;
};

const TRACE_ROWS: readonly TraceRow[] = [
  {route: 'GET /checkout', region: 'NYC', ms: 9, startRatio: 0.06, triggerAt: 48},
  {route: 'GET /session', region: 'FRA', ms: 11, startRatio: 0.10, triggerAt: 56},
  {route: 'POST /sync', region: 'NRT', ms: 14, startRatio: 0.14, triggerAt: 64},
  {route: 'GET /catalog', region: 'SIN', ms: 16, startRatio: 0.18, triggerAt: 72},
  {route: 'GET /profile', region: 'SYD', ms: 18, startRatio: 0.22, triggerAt: 80},
];

type Pt = readonly [number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function evalCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, u: number): Pt {
  const m = 1 - u;
  const x =
    m * m * m * p0[0] +
    3 * m * m * u * p1[0] +
    3 * m * u * u * p2[0] +
    u * u * u * p3[0];
  const y =
    m * m * m * p0[1] +
    3 * m * m * u * p1[1] +
    3 * m * u * u * p2[1] +
    u * u * u * p3[1];
  return [x, y];
}

const PIVOT: Pt = [230, 195];
const UPPER_C1: Pt = [335, 195];
const UPPER_C2: Pt = [370, 105];
const UPPER_END: Pt = [492, 105];

const LOWER_C1: Pt = [335, 195];
const LOWER_C2: Pt = [370, 285];
const LOWER_END: Pt = [492, 285];

export const Scene03ProdCutover: React.FC<Scene03Props> = ({accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Fast architectural settle (frames 0..24), then strictly flat for zero shimmer
  const settleU = interpolate(frame, [0, 24], [0, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const settleY = lerp(22, 0, settleU);
  const settleScale = lerp(1.03, 1.0, settleU);

  // Atomic cutover switch snap at frame 46..74
  const switchSpring = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: {damping: 18, stiffness: 240},
  });
  const isProd = frame >= 48;

  // Sweep highlight along upper v2.4.0 rail when cutover fires
  const upperBeamU = interpolate(frame, [46, 68], [0, 1], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lowerDrainOp = interpolate(frame, [46, 68], [0.75, 0.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Switch arm rotates crisply from +22deg (towards v2.3.9) to -22deg (locked to v2.4.0)
  const armAngleDeg = lerp(22, -22, switchSpring);

  // 5 deterministic light-pulse packets travelling along ingress -> active branch
  const pulseTimes = [0, 0.2, 0.4, 0.6, 0.8].map((offset) => {
    const cycle = (frame / 72 + offset) % 1;
    return cycle;
  });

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
            'radial-gradient(ellipse 70% 58% at 50% 44%, rgba(56,189,248,0.14), transparent 72%)',
        }}
      />

      <div
        style={{
          width: 1580,
          transform:
            frame >= 24
              ? 'none'
              : `translate3d(0, ${settleY}px, 0) scale(${settleScale})`,
          transformOrigin: 'center center',
        }}
      >
        <div
          style={{
            backgroundColor: '#0B1018',
            border: isProd
              ? '1.5px solid rgba(56,189,248,0.42)'
              : '1.5px solid rgba(255,255,255,0.10)',
            borderRadius: 28,
            padding: '38px 44px',
            boxShadow: isProd
              ? '0 44px 120px rgba(0,0,0,0.72), 0 0 48px rgba(56,189,248,0.11)'
              : '0 44px 120px rgba(0,0,0,0.72)',
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          {/* Header Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 22,
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div style={{display: 'flex', alignItems: 'baseline', gap: 16}}>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: '-0.025em',
                  color: '#F8FAFC',
                }}
              >
                v2.4.0
              </span>
              <span
                style={{
                  fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                  fontSize: 17,
                  letterSpacing: '0.02em',
                  color: '#64748B',
                }}
              >
                e4f82a
              </span>
            </div>

            <div
              style={{
                fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 18,
                fontWeight: 700,
                color: isProd ? accent : '#94A3B8',
                minWidth: 360,
                textAlign: 'right',
              }}
            >
              {isProd ? 'PRODUCTION · 38/38 REGIONS' : 'CANARY 10% · v2.4.0'}
            </div>
          </div>

          {/* Main Two-Column Stage */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.05fr 0.95fr',
              gap: 32,
              alignItems: 'stretch',
            }}
          >
            {/* Left Panel: Atomic Zero-Downtime Traffic Router */}
            <div
              style={{
                backgroundColor: '#070A10',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 20,
                padding: '24px 26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg viewBox="0 0 680 390" style={{width: '100%', height: 410}}>
                {/* Ingress Trunk Rail */}
                <line
                  x1="46"
                  y1="195"
                  x2="230"
                  y2="195"
                  stroke="rgba(248,250,252,0.28)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Ingress Label */}
                <text
                  x="46"
                  y="168"
                  fill="#94A3B8"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="ui-monospace, Menlo, monospace"
                >
                  HTTPS INGRESS
                </text>
                <circle cx="46" cy="195" r="7" fill="#F8FAFC" stroke={accent} strokeWidth="3" />

                {/* Lower Rail -> v2.3.9 (drains on cutover) */}
                <path
                  d={`M ${PIVOT[0]} ${PIVOT[1]} C ${LOWER_C1[0]} ${LOWER_C1[1]}, ${LOWER_C2[0]} ${LOWER_C2[1]}, ${LOWER_END[0]} ${LOWER_END[1]}`}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth={isProd ? '2' : '3.5'}
                  strokeLinecap="round"
                  opacity={lowerDrainOp}
                />

                {/* Upper Rail -> v2.4.0 base canary track + ignited active cyan beam */}
                <path
                  d={`M ${PIVOT[0]} ${PIVOT[1]} C ${UPPER_C1[0]} ${UPPER_C1[1]}, ${UPPER_C2[0]} ${UPPER_C2[1]}, ${UPPER_END[0]} ${UPPER_END[1]}`}
                  fill="none"
                  stroke="rgba(56,189,248,0.28)"
                  strokeWidth="2.5"
                  strokeDasharray="6 7"
                />
                <path
                  d={`M ${PIVOT[0]} ${PIVOT[1]} C ${UPPER_C1[0]} ${UPPER_C1[1]}, ${UPPER_C2[0]} ${UPPER_C2[1]}, ${UPPER_END[0]} ${UPPER_END[1]}`}
                  fill="none"
                  stroke={accent}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={100}
                  strokeDashoffset={100 * (1 - upperBeamU)}
                />

                {/* Deterministic Fiber Packet Pulses */}
                {pulseTimes.map((u, idx) => {
                  let px: number;
                  let py: number;
                  const onUpper = isProd;
                  if (u < 0.36) {
                    const segU = u / 0.36;
                    px = lerp(46, PIVOT[0], segU);
                    py = PIVOT[1];
                  } else {
                    const segU = (u - 0.36) / 0.64;
                    const pt = onUpper
                      ? evalCubic(PIVOT, UPPER_C1, UPPER_C2, UPPER_END, segU)
                      : evalCubic(PIVOT, LOWER_C1, LOWER_C2, LOWER_END, segU);
                    px = pt[0];
                    py = pt[1];
                  }
                  return (
                    <circle
                      key={idx}
                      cx={px}
                      cy={py}
                      r={onUpper ? 5.5 : 4.5}
                      fill={onUpper ? '#F8FAFC' : '#CBD5E1'}
                      stroke={onUpper ? accent : '#64748B'}
                      strokeWidth="2.5"
                    />
                  );
                })}

                {/* Central Machined Switch Pivot Node */}
                <g transform={`translate(${PIVOT[0]}, ${PIVOT[1]})`}>
                  <circle
                    r="22"
                    fill="#0D1422"
                    stroke={isProd ? accent : 'rgba(255,255,255,0.24)'}
                    strokeWidth="2.5"
                  />
                  <g transform={`rotate(${armAngleDeg})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="26"
                      y2="0"
                      stroke={isProd ? accent : '#CBD5E1'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </g>
                  <circle r="6" fill={isProd ? accent : '#F8FAFC'} />
                </g>

                {/* Target Card: v2.4.0 (Upper) */}
                <g>
                  <rect
                    x="495"
                    y="68"
                    width="162"
                    height="74"
                    rx="14"
                    fill={isProd ? 'rgba(56,189,248,0.12)' : '#0D121D'}
                    stroke={isProd ? accent : 'rgba(255,255,255,0.12)'}
                    strokeWidth={isProd ? '2' : '1.2'}
                  />
                  <text
                    x="514"
                    y="99"
                    fill="#F8FAFC"
                    fontSize="18"
                    fontWeight="700"
                    fontFamily="ui-monospace, Menlo, monospace"
                  >
                    v2.4.0
                  </text>
                  <text
                    x="514"
                    y="124"
                    fill={isProd ? accent : '#64748B'}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="ui-monospace, Menlo, monospace"
                  >
                    {isProd ? '100% TRAFFIC' : '10% CANARY'}
                  </text>
                </g>

                {/* Target Card: v2.3.9 (Lower) */}
                <g opacity={isProd ? 0.55 : 1}>
                  <rect
                    x="495"
                    y="248"
                    width="162"
                    height="74"
                    rx="14"
                    fill="#0D121D"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1.2"
                  />
                  <text
                    x="514"
                    y="279"
                    fill={isProd ? '#94A3B8' : '#F8FAFC'}
                    fontSize="18"
                    fontWeight="700"
                    fontFamily="ui-monospace, Menlo, monospace"
                  >
                    v2.3.9
                  </text>
                  <text
                    x="514"
                    y="304"
                    fill="#64748B"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="ui-monospace, Menlo, monospace"
                  >
                    {isProd ? '0% · STANDBY' : '90% ACTIVE'}
                  </text>
                </g>

                {/* Bottom SVG State Readout */}
                <line
                  x1="28"
                  y1="350"
                  x2="652"
                  y2="350"
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                />
                <text
                  x="28"
                  y="376"
                  fill="#64748B"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="ui-monospace, Menlo, monospace"
                >
                  ZERO-DOWNTIME ATOMIC SWITCH
                </text>
                <text
                  x="652"
                  y="376"
                  textAnchor="end"
                  fill={isProd ? accent : '#64748B'}
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="ui-monospace, Menlo, monospace"
                >
                  0 DROPPED REQUESTS
                </text>
              </svg>
            </div>

            {/* Right Panel: Live Multi-Region Edge Trace Waterfall */}
            <div
              style={{
                backgroundColor: '#070A10',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 20,
                padding: '28px 30px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: 18,
                  borderBottom: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <span style={{fontSize: 18, fontWeight: 600, color: '#CBD5E1'}}>
                  Edge Traces
                </span>
                <span
                  style={{
                    fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: 16,
                    fontWeight: 700,
                    color: accent,
                    opacity: isProd ? 1 : 0.35,
                  }}
                >
                  P95 · 14 MS
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                  marginTop: 20,
                }}
              >
                {TRACE_ROWS.map((row) => {
                  const p = interpolate(
                    frame,
                    [row.triggerAt, row.triggerAt + 14],
                    [0, 1],
                    {
                      easing: Easing.bezier(0.16, 1, 0.3, 1),
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    },
                  );
                  const barScale = interpolate(
                    frame,
                    [row.triggerAt + 4, row.triggerAt + 22],
                    [0, 1],
                    {
                      easing: Easing.bezier(0.16, 1, 0.3, 1),
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    },
                  );
                  const widthPct = (row.ms / 24) * 72;
                  const leftPct = row.startRatio * 100;

                  return (
                    <div
                      key={row.route}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '164px 52px 46px 1fr 64px',
                        alignItems: 'center',
                        gap: 14,
                        padding: '13px 16px',
                        borderRadius: 12,
                        backgroundColor: '#0D121D',
                        border: '1px solid rgba(255,255,255,0.06)',
                        opacity: 0.22 + 0.78 * p,
                        transform: p >= 1 ? 'none' : `translate3d(${(1 - p) * 18}px, 0, 0)`,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                          fontSize: 15,
                          fontWeight: 600,
                          color: '#F8FAFC',
                        }}
                      >
                        {row.route}
                      </span>

                      <span
                        style={{
                          fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                          fontSize: 14,
                          color: '#94A3B8',
                        }}
                      >
                        {row.region}
                      </span>

                      <span
                        style={{
                          fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                          fontSize: 14,
                          fontWeight: 700,
                          color: p > 0.5 ? accent : '#64748B',
                        }}
                      >
                        200
                      </span>

                      <div
                        style={{
                          position: 'relative',
                          height: 8,
                          borderRadius: 999,
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            borderRadius: 999,
                            backgroundColor: accent,
                            transformOrigin: 'left center',
                            transform: barScale >= 1 ? 'none' : `scaleX(${barScale})`,
                          }}
                        />
                      </div>

                      <span
                        style={{
                          fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
                          fontVariantNumeric: 'tabular-nums',
                          fontSize: 15,
                          fontWeight: 600,
                          color: p > 0.5 ? '#E2E8F0' : '#64748B',
                          textAlign: 'right',
                        }}
                      >
                        {row.ms} ms
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
