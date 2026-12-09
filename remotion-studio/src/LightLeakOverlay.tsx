import {lightLeak} from '@remotion/effects/light-leak';
import {interpolate, Solid, useCurrentFrame, useVideoConfig} from 'remotion';

type LightLeakOverlayProps = {
  readonly seed?: number;
  readonly hueShift?: number;
};

export const LightLeakOverlay: React.FC<LightLeakOverlayProps> = ({
  seed = 4,
  hueShift = 205,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames, height, width} = useVideoConfig();

  return (
    <Solid
      width={width}
      height={height}
      style={{
        mixBlendMode: 'screen',
        opacity: 0.32,
      }}
      effects={[
        lightLeak({
          seed,
          hueShift,
          progress: interpolate(frame, [0, durationInFrames - 1], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }),
      ]}
    />
  );
};
