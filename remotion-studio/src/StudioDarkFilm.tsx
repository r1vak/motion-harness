import {TransitionSeries, springTiming} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {AbsoluteFill, Sequence} from 'remotion';
import {LightLeakOverlay} from './LightLeakOverlay';
import {Scene01CommandHook} from './Scene01CommandHook';
import {Scene02GlobalEdge} from './Scene02GlobalEdge';
import {Scene03ProdCutover} from './Scene03ProdCutover';
import {Scene04BrandPackshot} from './Scene04BrandPackshot';
import {Watermark} from './Watermark';

export type StudioDarkFilmProps = {
  readonly brandName: string;
  readonly domain: string;
  readonly accent: string;
};

export const StudioDarkFilm: React.FC<StudioDarkFilmProps> = ({
  brandName,
  domain,
  accent,
}) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#06080D',
        WebkitFontSmoothing: 'antialiased',
        textRendering: 'geometricPrecision',
      }}
    >
      {/* 108 + 138 + 136 + 174 - 18 - 18 - 16 = 504 frames @ 60fps (8.40s) */}
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={108}>
          <Scene01CommandHook accent={accent} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({direction: 'from-bottom'})}
          timing={springTiming({config: {damping: 200}, durationInFrames: 18})}
          motionBlur={{shutterAngle: 180, samples: 16}}
        />

        <TransitionSeries.Sequence durationInFrames={138}>
          <Scene02GlobalEdge brandName={brandName} accent={accent} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({direction: 'from-right'})}
          timing={springTiming({config: {damping: 200}, durationInFrames: 18})}
          motionBlur={{shutterAngle: 180, samples: 16}}
        />

        <TransitionSeries.Sequence durationInFrames={136}>
          <Scene03ProdCutover accent={accent} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({direction: 'from-top'})}
          timing={springTiming({config: {damping: 200}, durationInFrames: 16})}
          motionBlur={{shutterAngle: 180, samples: 16}}
        />

        <TransitionSeries.Sequence durationInFrames={174}>
          <Scene04BrandPackshot
            brandName={brandName}
            domain={domain}
            accent={accent}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Optical cool cyan light leaks kissing Scene 1->2 and Scene 3->4 cuts */}
      <Sequence from={84} durationInFrames={34}>
        <LightLeakOverlay seed={4} hueShift={205} />
      </Sequence>
      <Sequence from={326} durationInFrames={30}>
        <LightLeakOverlay seed={9} hueShift={195} />
      </Sequence>

      <Watermark />
    </AbsoluteFill>
  );
};
