/**
 * The compositions the studio lists: each act whole, and each beat alone (under the same look), to
 * judge and scrub one at a time.
 */
import { AbsoluteFill, Audio, Composition, Folder, staticFile } from 'remotion'
import { EXTENDED, REPLACED } from './beats/Features.tsx'
import { compare, compareDark, renderAll, renderAllDark } from './beats/RenderAll.tsx'
import { themeSwitch } from './beats/Theme.tsx'
import { Act, ACT_1, ACT_2, ACT_2_SUGGEST_TWICE, ACT_3, actSeconds } from './Trailer.tsx'
import { Sequence } from 'remotion'
import { orbitFlick } from './beats/OrbitFlick.tsx'
import { endIcon } from './beats/EndIcon.tsx'
import { BRIDGE, JOIN, JOIN_COMPARE, SHORT_CLIPS, SHORT_FLIP, STORY_CLIPS, STORY_FLIP } from './beats/Stories.tsx'
import { music, MUSIC_ON, musicNoCue } from './beats/Music.tsx'
import { beginsCut } from './beats/Start.tsx'
import { storyToStart } from './beats/Story.tsx'
import { FONTS, HorizonLine } from './beats/HorizonLine.tsx'
import { HorizonVoice } from './beats/HorizonVoice.tsx'
import { FPS, frames, HEIGHT, WIDTH } from './video.ts'

const size = { fps: FPS, width: WIDTH, height: HEIGHT }
/** `assets/music/First_Step-from-20s.wav`'s length, in seconds. */
const FIRST_STEP_SECONDS = 87.78229
/**
 * Act 2, the join and the stories into the end (the owner, 2026-12-14): no app Cue at all, First Step
 * from 20 s straight in from the moment the Music switch turns music on, ending where it ends (1.25 s
 * before the icon finishes, which stays silent).
 */
const ACT_2_INTO_END = [...ACT_2.slice(0, -1), musicNoCue, JOIN, ...STORY_FLIP, BRIDGE, ...STORY_CLIPS, orbitFlick, endIcon]
const MUSIC_STARTS = actSeconds(ACT_2.slice(0, -1)) / FPS + MUSIC_ON
/**
 * The short trailer, whole (the owner, 2026-12-14): act 1, act 2, Render all and Compare, the join
 * from Compare and the shorter run of stories into the end, First Step from 20 s from the Music
 * switch, as above.
 */
const SHORT_TRAILER = [
  ...ACT_1, ...ACT_2.slice(0, -1), musicNoCue, renderAll, compare, JOIN_COMPARE,
  ...SHORT_FLIP, BRIDGE, ...SHORT_CLIPS, orbitFlick, endIcon,
]
const SHORT_MUSIC_STARTS = actSeconds([...ACT_1, ...ACT_2.slice(0, -1)]) / FPS + MUSIC_ON


export function Root() {
  return (
    <>
      <Composition id='Act1' component={() => <Act beats={ACT_1} room />} durationInFrames={actSeconds(ACT_1)} {...size} />
      {/* Into the story from Start Roleplay's click by the hard cut it was, kept beside the push the
          act has (the owner, 2026-12-14: the cut was jumpy). */}
      <Composition
        id='Act1-cut'
        component={() => <Act beats={[...ACT_1.slice(0, -1), beginsCut]} room />}
        durationInFrames={actSeconds(ACT_1)}
        {...size}
      />
      <Folder name='Act1-beats'>
        {ACT_1.map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => <Act beats={[b]} />}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
      <Composition id='Act2' component={() => <Act beats={ACT_2} room />} durationInFrames={actSeconds(ACT_2)} {...size} />
      <Folder name='Act2-beats'>
        {ACT_2.map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => <Act beats={[b]} />}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
      <Composition id='Act3' component={() => <Act beats={ACT_3} room cue />} durationInFrames={actSeconds(ACT_3)} {...size} />
      <Folder name='Act3-beats'>
        {[...ACT_3, renderAllDark, compareDark, ...REPLACED].map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => <Act beats={[b]} />}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
      {/* Put aside for the second, extended trailer (the owner, 2026-12-11). */}
      <Folder name='Extended-beats'>
        <Composition
          id='Act2-suggest-twice'
          component={() => <Act beats={ACT_2_SUGGEST_TWICE} room />}
          durationInFrames={actSeconds(ACT_2_SUGGEST_TWICE)}
          {...size}
        />
        {[themeSwitch, ...EXTENDED].map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => <Act beats={[b]} />}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
      <Folder name='Montage'>
        {[orbitFlick].map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => <Act beats={[b]} />}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
      <Folder name='End'>
        {[endIcon].map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => <Act beats={[b]} />}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
      {/* Beats without the act's look (its vignette), for a still another beat holds
          (`capture/still.ts`): act 2's and Compare's last frames, which the joins into the stories push in on. */}
      <Folder name='Raw'>
        <Composition id='Raw-Act1-StoryToStart' component={storyToStart.Component} durationInFrames={frames(storyToStart.seconds)} {...size} />
        <Composition id='Raw-Act2-Music' component={music.Component} durationInFrames={frames(music.seconds)} {...size} />
        <Composition id='Raw-Act3-Compare' component={compare.Component} durationInFrames={frames(compare.seconds)} {...size} />
      </Folder>
      {/* The short trailer's run of stories, the bridge and the clips, each beat alone (2026-12-14). */}
      <Composition
        id='Scratch-act2-into-end'
        component={() => (
          <AbsoluteFill>
            <Act beats={ACT_2_INTO_END} room />
            <Sequence from={Math.round(MUSIC_STARTS * FPS)} layout='none'>
              <Audio src={staticFile('music/First_Step-from-20s.wav')} />
            </Sequence>
          </AbsoluteFill>
        )}
        durationInFrames={actSeconds(ACT_2_INTO_END)}
        {...size}
      />
      <Composition
        id='Scratch-short-trailer'
        component={() => (
          <AbsoluteFill>
            <Act beats={SHORT_TRAILER} room />
            <Sequence from={Math.round(SHORT_MUSIC_STARTS * FPS)} layout='none'>
              <Audio src={staticFile('music/First_Step-from-20s.wav')} />
            </Sequence>
          </AbsoluteFill>
        )}
        durationInFrames={actSeconds(SHORT_TRAILER)}
        {...size}
      />
      {/* Act 2 into the stories: the join alone, to put in where wanted, and in its place between
          act 2's last beat and the first stories, to judge (the owner, 2026-12-14). */}
      <Composition id='Act2-into-stories' component={() => <Act beats={[JOIN]} />} durationInFrames={frames(JOIN.seconds)} {...size} />
      <Composition id='Compare-into-stories' component={() => <Act beats={[JOIN_COMPARE]} />} durationInFrames={frames(JOIN_COMPARE.seconds)} {...size} />
      <Composition
        id='Scratch-act2-into-stories'
        component={() => <Act beats={[music, JOIN, ...STORY_FLIP.slice(0, 3)]} />}
        durationInFrames={actSeconds([music, JOIN, ...STORY_FLIP.slice(0, 3)])}
        {...size}
      />
      <Folder name='Stories-beats'>
        {[...STORY_FLIP, BRIDGE, ...STORY_CLIPS, ...SHORT_FLIP, ...SHORT_CLIPS].map((b) => (
          <Composition key={b.id} id={b.id} component={() => <Act beats={[b]} />} durationInFrames={frames(b.seconds)} {...size} />
        ))}
      </Folder>
      {/* Scratch (2026-12-11): the flick straight into the end, to judge the join. */}
      <Folder name='Scratch'>
        {/* The run of stories, their clips in the page's picture, the flick and the end (the owner,
            2026-12-14: a draft of five stories), with First Step ending on the icon as above. */}
        {[{ id: 'Scratch-stories-into-end', flip: STORY_FLIP }].map(({ id, flip }) => {
          const beats = [...flip, BRIDGE, ...STORY_CLIPS, orbitFlick, endIcon]
          return (
            <Composition
              key={id}
              id={id}
              component={() => (
                <AbsoluteFill>
                  <Act beats={beats} />
                  <Audio
                    src={staticFile('music/First_Step-from-20s.wav')}
                    trimBefore={Math.round((FIRST_STEP_SECONDS - actSeconds(beats) / FPS) * FPS)}
                  />
                </AbsoluteFill>
              )}
              durationInFrames={actSeconds(beats)}
              {...size}
            />
          )
        })}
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
    </>
  )
}
