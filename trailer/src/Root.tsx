/**
 * The compositions the studio lists: each act whole, and each beat alone (under the same look), to
 * judge and scrub one at a time.
 */
import { AbsoluteFill, Audio, Composition, Folder, staticFile } from 'remotion'
import { EXTENDED } from './beats/Features.tsx'
import { Act, ACT_1, ACT_2, ACT_2_SPOKEN, ACT_2_SUGGEST_TWICE, ACT_3, actSeconds } from './Trailer.tsx'
import { voiceSpoken } from './beats/Voice.tsx'
import { suggestTwice } from './beats/Message.tsx'
import { orbitFlick } from './beats/OrbitFlick.tsx'
import { endIcon } from './beats/EndIcon.tsx'
import { FONTS, HorizonLine } from './beats/HorizonLine.tsx'
import { HorizonVoice } from './beats/HorizonVoice.tsx'
import { FPS, frames, HEIGHT, WIDTH } from './video.ts'

const size = { fps: FPS, width: WIDTH, height: HEIGHT }
/** `assets/music/First_Step-from-20s.wav`'s length, in seconds. */
const FIRST_STEP_SECONDS = 87.78229


export function Root() {
  return (
    <>
      <Composition id='Act1' component={() => <Act beats={ACT_1} room />} durationInFrames={actSeconds(ACT_1)} {...size} />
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
      <Composition
        id='Act2-spoken'
        component={() => <Act beats={ACT_2_SPOKEN} room />}
        durationInFrames={actSeconds(ACT_2_SPOKEN)}
        {...size}
      />
      <Composition
        id='Act2-suggest-twice'
        component={() => <Act beats={ACT_2_SUGGEST_TWICE} room />}
        durationInFrames={actSeconds(ACT_2_SUGGEST_TWICE)}
        {...size}
      />
      <Folder name='Act2-beats'>
        {[...ACT_2, voiceSpoken, suggestTwice].map((b) => (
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
        {ACT_3.map((b) => (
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
        {EXTENDED.map((b) => (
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
      {/* Scratch (2026-12-11): the flick straight into the end, to judge the join. */}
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
    </>
  )
}
