import {Composition} from 'remotion';
import {StudioDarkFilm} from './StudioDarkFilm';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StudioDarkFilm"
        component={StudioDarkFilm}
        durationInFrames={504}
        fps={60}
        width={1920}
        height={1080}
        defaultProps={{
          brandName: 'Vektor',
          domain: 'vektor.dev',
          accent: '#38BDF8',
        }}
      />
    </>
  );
};
