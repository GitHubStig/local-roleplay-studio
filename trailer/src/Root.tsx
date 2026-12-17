/**
 * The compositions the studio lists, in two folders (the owner, 2026-12-14): the Trailer, the short
 * cut that sells the app, whole, each act and each beat alone (under the same look), to judge and
 * scrub one at a time; and the Feature reel, for viewers who have seen the trailer, each feature
 * slower and in more detail, for now the material it starts from (act 3's features as they were cut
 * for the trailer, and the beats put aside for an extended trailer), most of it to make again.
 */
import { AbsoluteFill, Audio, Composition, Folder, Sequence, staticFile } from 'remotion'
import { EXTENDED, REPLACED } from './beats/Features.tsx'
import { compare, compareDark, renderAll, renderAllDark } from './beats/RenderAll.tsx'
import { themeSwitch } from './beats/Theme.tsx'
import { Act, ACT_1, ACT_2, ACT_2_SUGGEST_TWICE, ACT_3, actSeconds } from './Trailer.tsx'
import { orbitFlick } from './beats/OrbitFlick.tsx'
import { endIcon } from './beats/EndIcon.tsx'
import { BRIDGE, JOIN_COMPARE, STORY_CLIPS, STORY_FLIP } from './beats/Stories.tsx'
import { MUSIC_ON, musicNoCue } from './beats/Music.tsx'
import { beginsCut } from './beats/Start.tsx'
import { storyToStart } from './beats/Story.tsx'
import { FONTS, HorizonLine } from './beats/HorizonLine.tsx'
import { HorizonVoice } from './beats/HorizonVoice.tsx'
import { TrailerMusic } from './TrailerMusic.tsx'
import { FPS, frames, HEIGHT, WIDTH } from './video.ts'
import type { Beat } from './beats/beat.ts'

const size = { fps: FPS, width: WIDTH, height: HEIGHT }
/** `assets/music/First_Step-from-20s.wav`'s length, in seconds. */
const FIRST_STEP_SECONDS = 87.78229
/** A beat alone, under the act's look. */
const beatComposition = (b: Beat) => (
  <Composition key={b.id} id={b.id} component={() => <Act beats={[b]} />} durationInFrames={frames(b.seconds)} {...size} />
)

/**
 * The short trailer, whole (the owner, 2026-12-14): act 1, act 2, Render all and Compare, the join
 * from Compare and the run of stories into the end, First Step from 20 s from the Music
 * switch (no app Cue at all), ending where it ends, on the icon.
 */
const SHORT_TRAILER = [
  ...ACT_1, ...ACT_2.slice(0, -1), musicNoCue, renderAll, compare, JOIN_COMPARE,
  ...STORY_FLIP, BRIDGE, ...STORY_CLIPS, orbitFlick, endIcon,
]
const SHORT_MUSIC_STARTS = actSeconds([...ACT_1, ...ACT_2.slice(0, -1)]) / FPS + MUSIC_ON


export function Root() {
  return (
    <>
      <Folder name='Trailer'>
        {/* The whole cut (2 min 24.3 s), First Step from the Music switch; and the same with the piece made
            to replace it: the tavern's Cue, then a piano, violins and bass, and a faint choir at the end
            (docs/bench/trailer-music). */}
        {[
          { id: 'Short-trailer', music: <Audio src={staticFile('music/First_Step-from-20s.wav')} /> },
          { id: 'Short-trailer-new-music', music: <TrailerMusic /> },
        ].map(({ id, music }) => (
          <Composition
            key={id}
            id={id}
            component={() => (
              <AbsoluteFill>
                <Act beats={SHORT_TRAILER} room />
                <Sequence from={Math.round(SHORT_MUSIC_STARTS * FPS)} layout='none'>{music}</Sequence>
              </AbsoluteFill>
            )}
            durationInFrames={actSeconds(SHORT_TRAILER)}
            {...size}
          />
        ))}
        {/* The same cut with no music, the app's own sounds kept, to lay a new piece over. */}
        <Composition
          id='Short-trailer-no-music'
          component={() => <Act beats={SHORT_TRAILER} room />}
          durationInFrames={actSeconds(SHORT_TRAILER)}
          {...size}
        />
        <Composition id='Act1' component={() => <Act beats={ACT_1} room />} durationInFrames={actSeconds(ACT_1)} {...size} />
        {/* Into the story from Start Roleplay's click by the hard cut it was, kept beside the push the
            act has (the owner, 2026-12-14: the cut was jumpy). */}
        <Composition
          id='Act1-cut'
          component={() => <Act beats={[...ACT_1.slice(0, -1), beginsCut]} room />}
          durationInFrames={actSeconds(ACT_1)}
          {...size}
        />
        <Composition id='Act2' component={() => <Act beats={ACT_2} room />} durationInFrames={actSeconds(ACT_2)} {...size} />
        <Folder name='Act1-beats'>{ACT_1.map(beatComposition)}</Folder>
        <Folder name='Act2-beats'>{ACT_2.map(beatComposition)}</Folder>
        {/* Act 3, in the trailer: Render all and Compare, and the join from Compare into the stories. */}
        <Folder name='Act3-beats'>{[renderAll, compare, JOIN_COMPARE].map(beatComposition)}</Folder>
        <Folder name='Stories-beats'>{[...STORY_FLIP, BRIDGE, ...STORY_CLIPS].map(beatComposition)}</Folder>
        <Folder name='Montage'>{[orbitFlick].map(beatComposition)}</Folder>
        <Folder name='End'>{[endIcon].map(beatComposition)}</Folder>
        <Folder name='Scratch'>
          <Composition
            id='Scratch-flick-into-end'
            component={() => <Act beats={[orbitFlick, endIcon]} />}
            durationInFrames={actSeconds([orbitFlick, endIcon])}
            {...size}
          />
          {/* With the end of First Step under it (the owner, 2026-12-11): its last 23 s, ending as the
              scratch does, so the music's ending lands on the icon (its first 0.8 s fall before the
              start); alone, with the written line in Parisienne, whispered, and both. */}
          {[
            { id: 'music' },
            { id: 'music-line', line: true },
            { id: 'music-whisper', whisper: true },
            { id: 'music-whisper-line', line: true, whisper: true },
          ].map(({ id, line, whisper }) => (
            <Composition
              key={id}
              id={`Scratch-flick-into-end-${id}`}
              component={() => (
                <AbsoluteFill>
                  <Act beats={[orbitFlick, endIcon]} />
                  {line && <HorizonLine font={FONTS.find((f) => f.name === 'parisienne')!} />}
                  {whisper && <HorizonVoice />}
                  <Audio
                    src={staticFile('music/First_Step-from-20s.wav')}
                    trimBefore={Math.round((FIRST_STEP_SECONDS - actSeconds([orbitFlick, endIcon]) / FPS) * FPS)}
                  />
                </AbsoluteFill>
              )}
              durationInFrames={actSeconds([orbitFlick, endIcon])}
              {...size}
            />
          ))}
          {/* The horizon pairs' line written over it, in several fonts to compare. */}
          {FONTS.map((font) => (
            <Composition
              key={`line-${font.name}`}
              id={`Scratch-flick-into-end-line-${font.name}`}
              component={() => (
                <AbsoluteFill>
                  <Act beats={[orbitFlick, endIcon]} />
                  <HorizonLine font={font} />
                </AbsoluteFill>
              )}
              durationInFrames={actSeconds([orbitFlick, endIcon])}
              {...size}
            />
          ))}
          {/* The line whispered in Elara's voice, alone and with the written line in Parisienne. */}
          <Composition
            id='Scratch-flick-into-end-whisper'
            component={() => (
              <AbsoluteFill>
                <Act beats={[orbitFlick, endIcon]} />
                <HorizonVoice />
              </AbsoluteFill>
            )}
            durationInFrames={actSeconds([orbitFlick, endIcon])}
            {...size}
          />
          <Composition
            id='Scratch-flick-into-end-whisper-line'
            component={() => (
              <AbsoluteFill>
                <Act beats={[orbitFlick, endIcon]} />
                <HorizonLine font={FONTS.find((f) => f.name === 'parisienne')!} />
                <HorizonVoice />
              </AbsoluteFill>
            )}
            durationInFrames={actSeconds([orbitFlick, endIcon])}
            {...size}
          />
        </Folder>
        {/* Beats without the act's look (its vignette), for a still another beat holds
            (`capture/still.ts`): Start Roleplay's click, which act 1 pushes on through, and Compare's
            last frame, which the join into the stories pushes in on. */}
        <Folder name='Raw'>
          <Composition id='Raw-Act1-StoryToStart' component={storyToStart.Component} durationInFrames={frames(storyToStart.seconds)} {...size} />
          <Composition id='Raw-Act3-Compare' component={compare.Component} durationInFrames={frames(compare.seconds)} {...size} />
        </Folder>
      </Folder>
      <Folder name='Feature-reel'>
        {/* Act 3 as it was cut for the trailer before the stories (2026-12-09 to 12-13): Render all,
            Compare and a beat per feature, the Cue under it. */}
        <Composition id='Old-act3' component={() => <Act beats={ACT_3} room cue />} durationInFrames={actSeconds(ACT_3)} {...size} />
        <Folder name='Features-beats'>
          {[...ACT_3.slice(2), renderAllDark, compareDark, ...REPLACED].map(beatComposition)}
        </Folder>
        {/* Put aside for the extended trailer (the owner, 2026-12-11), now the reel. */}
        <Folder name='Extended-beats'>
          <Composition
            id='Act2-suggest-twice'
            component={() => <Act beats={ACT_2_SUGGEST_TWICE} room />}
            durationInFrames={actSeconds(ACT_2_SUGGEST_TWICE)}
            {...size}
          />
          {[themeSwitch, ...EXTENDED].map(beatComposition)}
        </Folder>
      </Folder>
    </>
  )
}
