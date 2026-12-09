import {AbsoluteFill} from 'remotion';

export const Watermark: React.FC = () => {
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          right: 44,
          bottom: 34,
          fontFamily: '"SF Mono", ui-monospace, Menlo, monospace',
          fontSize: 18,
          fontWeight: 600,
          letterSpacing: '0.04em',
          color: 'rgba(248, 250, 252, 0.40)',
          WebkitFontSmoothing: 'antialiased',
          textRendering: 'geometricPrecision',
        }}
      >
        @r1vak
      </div>
    </AbsoluteFill>
  );
};
