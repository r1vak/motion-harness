import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

type Scene01Props = {
  readonly accent: string;
};

const COMMAND_TEXT = 'vektor deploy --prod';

export const Scene01CommandHook: React.FC<Scene01Props> = ({accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Fast 12-frame focal settle locking strictly to scale(1) so typography stays rock-solid
  const line1Scale = interpolate(frame, [0, 12], [1.025, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const line2Y = interpolate(frame, [12, 34], [112, 0], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const line2Op = interpolate(frame, [12, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Command typing animation (frames 8..56) with solid non-strobing cursor
  const charsShown = Math.floor(
    interpolate(frame, [8, 56], [4, COMMAND_TEXT.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const typed = COMMAND_TEXT.slice(0, charsShown);
  const cursorVisible = frame < 66;

  // Enter keycap tactile slam at frames 66..84
  const enterSpring = spring({
    frame: Math.max(0, frame - 66),
    fps,
    config: {damping: 14, stiffness: 280},
  });
  const keyPress =
    frame >= 66 && frame <= 84 ? Math.sin(interpolate(frame, [66, 84], [0, Math.PI])) : 0;
  const launched = frame >= 70;

  const pulseOp =
    frame >= 68
      ? interpolate(frame, [68, 76, 106], [0, 0.65, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;
  const pulseScale = interpolate(frame, [68, 106], [0.7, 1.9], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Ambient energy on background spotlight & optical sheen (zero transform drift on text)
  const spotDriftX = interpolate(frame, [0, 108], [-40, 48], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sheenX = interpolate(frame, [0, 96], [-450, 2100], {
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
        overflow: 'hidden',
        WebkitFontSmoothing: 'antialiased',
        textRendering: 'geometricPrecision',
      }}
    >
      {/* Atmospheric radial stage lighting */}
      <div
        style={{
          position: 'absolute',
          inset: -60,
          background:
            'radial-gradient(ellipse 70% 56% at 52% 28%, rgba(56,189,248,0.16), transparent 72%)',
          transform: `translate3d(${spotDriftX}px, 0, 0)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
        }}
      />

      {/* Sweeping optical rim sheen */}
      <div
        style={{
          position: 'absolute',
          top: -200,
          left: 0,
          width: 420,
          height: 1520,
          transform: `translate3d(${sheenX}px, 0, 0) rotate(18deg)`,
          background:
            'linear-gradient(90deg, transparent, rgba(56,189,248,0.10), transparent)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: '124px 148px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top clean kinetic headline */}
        <div>
          <div style={{overflow: 'hidden', paddingBottom: 18}}>
            <div
              style={{
                fontSize: 142,
                fontWeight: 700,
                lineHeight: 0.98,
                letterSpacing: '-0.045em',
                transform: frame >= 12 ? 'none' : `scale(${line1Scale})`,
                transformOrigin: 'left center',
              }}
            >
              One command.
            </div>
          </div>
          <div style={{overflow: 'hidden', paddingBottom: 18}}>
            <div
              style={{
                fontSize: 142,
                fontWeight: 700,
                lineHeight: 0.98,
                letterSpacing: '-0.045em',
                color: accent,
                opacity: line2Op,
                transform: frame >= 34 ? 'translate3d(0, 0, 0)' : `translate3d(0, ${line2Y}%, 0)`,
              }}
            >
              Live worldwide.
            </div>
          </div>
        </div>

        {/* Bottom smoked-glass command capsule + Enter key trigger */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#0C111B',
            border: launched
              ? `1.5px solid ${accent}`
              : '1.5px solid rgba(255,255,255,0.13)',
            borderRadius: 24,
            padding: '26px 34px',
            boxShadow: launched
              ? '0 30px 90px rgba(0,0,0,0.72), 0 0 44px rgba(56,189,248,0.22)'
              : '0 30px 90px rgba(0,0,0,0.65)',
          }}
        >
          {/* Radial shockwave ring behind Enter on launch */}
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: '50%',
              width: 140,
              height: 140,
              marginTop: -70,
              borderRadius: '50%',
              border: `2px solid ${accent}`,
              opacity: pulseOp,
              transform: `scale(${pulseScale})`,
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: accent,
                backgroundColor: 'rgba(56,189,248,0.12)',
                padding: '9px 16px',
                borderRadius: 11,
              }}
            >
              $
            </span>
            <span style={{fontSize: 38, letterSpacing: '-0.02em', color: '#F8FAFC'}}>
              {typed}
              {cursorVisible && (
                <span
                  style={{
                    display: 'inline-block',
                    width: 18,
                    height: 36,
                    backgroundColor: accent,
                    verticalAlign: 'middle',
                    marginLeft: 6,
                  }}
                />
              )}
            </span>
          </div>

          <div
            style={{
              fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
              fontSize: 22,
              fontWeight: 700,
              padding: '15px 28px',
              borderRadius: 14,
              backgroundColor: launched ? accent : '#161E2E',
              color: launched ? '#06101B' : '#E2E8F0',
              border: '1px solid rgba(255,255,255,0.14)',
              transform:
                frame >= 66 && frame <= 84
                  ? `translate3d(0, ${keyPress * 5}px, 0) scale(${1 - keyPress * 0.07 + enterSpring * 0.0})`
                  : 'none',
              boxShadow: launched
                ? '0 0 28px rgba(56,189,248,0.45)'
                : '0 6px 0 #080C14',
            }}
          >
            {launched ? 'Deploying…' : 'Enter ↵'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
