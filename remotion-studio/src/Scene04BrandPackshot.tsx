import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

type Scene04Props = {
  readonly brandName: string;
  readonly domain: string;
  readonly accent: string;
};

export const Scene04BrandPackshot: React.FC<Scene04Props> = ({
  brandName,
  domain,
  accent,
}) => {
  const frame = useCurrentFrame();

  // Fast decisive settle by f=32 leaving 142 frames serene rock-solid hold with zero shimmer
  const settleU = interpolate(frame, [0, 32], [0, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = 1.08 - 0.08 * settleU;
  const subOp = interpolate(frame, [14, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subY = interpolate(frame, [14, 36], [18, 0], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sheenX = interpolate(frame, [8, 84], [-420, 2100], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#06080D',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif',
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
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
            'radial-gradient(ellipse 62% 52% at 50% 48%, rgba(56,189,248,0.18), transparent 72%)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: -200,
          left: 0,
          width: 420,
          height: 1500,
          transform: `translate3d(${sheenX}px, 0, 0) rotate(20deg)`,
          background:
            'linear-gradient(90deg, transparent, rgba(56,189,248,0.11), transparent)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 28,
          transform: frame >= 32 ? 'none' : `scale(${scale})`,
        }}
      >
        {/* Minimal Geometric Vektor Prism Emblem + Wordmark */}
        <div style={{display: 'flex', alignItems: 'center', gap: 34}}>
          <svg width="108" height="108" viewBox="0 0 108 108" fill="none">
            <rect
              x="4"
              y="4"
              width="100"
              height="100"
              rx="26"
              fill="#0D1524"
              stroke={accent}
              strokeOpacity="0.55"
              strokeWidth="2.5"
            />
            <path
              d="M31 35L54 77L77 35"
              stroke="#F8FAFC"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="54" cy="77" r="6" fill={accent} />
          </svg>

          <span
            style={{
              fontSize: 148,
              fontWeight: 700,
              letterSpacing: '-0.05em',
              lineHeight: 0.96,
            }}
          >
            {brandName}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            opacity: subOp,
            transform: frame >= 36 ? 'none' : `translate3d(0, ${subY}px, 0)`,
          }}
        >
          <div
            style={{
              fontSize: 38,
              color: '#CBD5E1',
              letterSpacing: '-0.02em',
              fontWeight: 500,
            }}
          >
            Ship in seconds. Run everywhere.
          </div>
          <div
            style={{
              fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
              fontSize: 22,
              color: accent,
              letterSpacing: '0.02em',
            }}
          >
            {domain}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
