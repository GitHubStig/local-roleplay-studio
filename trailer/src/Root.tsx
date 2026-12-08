/**
 * The compositions the studio lists: each act whole, and each beat alone (under the same look), to
 * judge and scrub one at a time.
 */
import { Composition, Folder } from 'remotion'
import { ScreenLook } from './ScreenLook.tsx'
import { Act, ACT_1, actSeconds } from './Trailer.tsx'
import { FPS, frames, HEIGHT, WIDTH } from './video.ts'

const size = { fps: FPS, width: WIDTH, height: HEIGHT }

export function Root() {
  return (
    <>
      <Composition id='Act1' component={() => <Act beats={ACT_1} />} durationInFrames={actSeconds(ACT_1)} {...size} />
      <Folder name='Act1-beats'>
        {ACT_1.map((b) => (
          <Composition
            key={b.id}
            id={b.id}
            component={() => (
              <ScreenLook>
                <b.Component />
              </ScreenLook>
            )}
            durationInFrames={frames(b.seconds)}
            {...size}
          />
        ))}
      </Folder>
    </>
  )
}
