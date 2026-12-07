import { Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { Background } from '../../components/Background';
import { GridLines } from '../../components/GridLines';
import { Scene00Intro } from './Scene00Intro';
import { Scene01Problem } from './Scene01Problem';
import { SceneConcentration } from './SceneConcentration';
import { SceneWorkflows } from './SceneWorkflows';
import { Scene03GapAnalysis } from './Scene03GapAnalysis';
import { Scene05Register } from './Scene05Register';
import { Scene06Alerts } from './Scene06Alerts';
import { Scene09CTA } from './Scene09CTA';

// Jobs-led storyboard with per-scene voiceover (frames @ 30fps). Scene lengths give each narration room.
// Scene00 Intro:          0 → 150  (5s)
// Scene01 Problem:      150 → 300  (5s)
// SceneConcentration:   300 → 570  (9s)  the moat: graph, not a list; nth-party single point of failure
// SceneWorkflows:       570 → 810  (8s)  the four jobs: new / existing / change / exit
// Scene03 GapAnalysis:  810 → 1050 (8s)  agents assess, evidence cited, your sign-off
// Scene05 Register:    1050 → 1230 (6s)  output: audit-ready Register + one-click EBA export
// Scene06 Alerts:      1230 → 1440 (7s)  change monitoring: a material change reopens the assessment
// Scene09 CTA:         1440 → 1620 (6s)  book a DORA diagnostic / start free
// Total: 1620 frames = 54s

const SCENES = [
  { from: 0, dur: 150, node: <Scene00Intro />, vo: 'audio/vo-00.mp3' },
  { from: 150, dur: 150, node: <Scene01Problem />, vo: 'audio/vo-01.mp3' },
  { from: 300, dur: 270, node: <SceneConcentration />, vo: 'audio/vo-02.mp3' },
  { from: 570, dur: 240, node: <SceneWorkflows />, vo: 'audio/vo-03.mp3' },
  { from: 810, dur: 240, node: <Scene03GapAnalysis />, vo: 'audio/vo-04.mp3' },
  { from: 1050, dur: 180, node: <Scene05Register />, vo: 'audio/vo-05.mp3' },
  { from: 1230, dur: 210, node: <Scene06Alerts />, vo: 'audio/vo-06.mp3' },
  { from: 1440, dur: 180, node: <Scene09CTA />, vo: 'audio/vo-07.mp3' },
];

export function ProductExplainer() {
  const { durationInFrames } = useVideoConfig();

  return (
    <Background variant="gradient">
      <GridLines opacity={0.03} />

      {/* Ambient background music — ducked under the voiceover (0.12), fades in 3s, out 4s. */}
      <Audio
        src={staticFile('audio/bg.mp3')}
        volume={(f) => {
          const fadeInEnd = 90;
          const fadeOutStart = durationInFrames - 120;
          const base = 0.12;
          if (f < fadeInEnd) return (f / fadeInEnd) * base;
          if (f > fadeOutStart) return ((durationInFrames - f) / 120) * base;
          return base;
        }}
      />

      {SCENES.map((s) => (
        <Sequence key={s.from} from={s.from} durationInFrames={s.dur}>
          {s.node}
          <Audio src={staticFile(s.vo)} volume={1} />
        </Sequence>
      ))}
    </Background>
  );
}
