/**
 * The horizon pairs' line (docs/research/trailer-making.md, "A line for the horizon pairs"; a scratch,
 * 2026-12-11): "There are so many worlds…" top left over the flick as the pairs turn, then "…and yet
 * they share the same sky" bottom right as they reach their backs and into the Idle Loops, gone just
 * before the end's morph, both clear of the pairs (the owner). Each is written from left to right by a
 * soft-edged sweep, a warm glow riding its edge and a few sparks drifting off it, and dissolves as a
 * whole, blurring away (the owner; a second sweep taking each away from the left was tried first).
 * Times are on the flick's clock (the end follows it at FLICK seconds). The fonts are OFL, in
 * `assets/fonts/` with their licences, several to compare (Great Vibes and Cormorant Garamond tried
 * first: not liked). The owner found it cheesy written out (kept in view) and is trying it whispered
 * (`HorizonVoice.tsx`).
 */
import { useEffect, useState } from 'react'
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { HEIGHT, WIDTH } from '../video.ts'

export type Font = {
  name: string
  family: string
  file: string
  size: number
  weight?: number
  spacing?: string
  caps?: boolean
}
export const FONTS: Font[] = [
  { name: 'cinzel', family: 'Cinzel', file: 'fonts/Cinzel.ttf', size: 104, weight: 500, spacing: '0.08em' },
  { name: 'marcellus', family: 'Marcellus', file: 'fonts/Marcellus-Regular.ttf', size: 112, spacing: '0.04em' },
  { name: 'fell', family: 'IM Fell English', file: 'fonts/IMFellEnglish-Italic.ttf', size: 128 },
  { name: 'playfair', family: 'Playfair Display', file: 'fonts/PlayfairDisplay-Italic.ttf', size: 112, weight: 400 },
  { name: 'parisienne', family: 'Parisienne', file: 'fonts/Parisienne-Regular.ttf', size: 140 },
  { name: 'raleway', family: 'Raleway', file: 'fonts/Raleway.ttf', size: 84, weight: 300, spacing: '0.3em', caps: true },
  { name: 'uncial', family: 'Uncial Antiqua', file: 'fonts/UncialAntiqua-Regular.ttf', size: 104 },
]

/** Where the end starts on the flick's clock, and when its morph begins. */
const FLICK = 13.7
const MORPH = FLICK + 1.5
/** Each line: its words, where it sits, when it's written and when it's taken away, in seconds. */
type Words = { text: string; corner: 'top-left' | 'bottom-right'; write: number[]; leave: number[] }
/**
 * The owner's wording (2026-12-11), at 70 % of the fonts' first sizes: the first line written early
 * and gone by 9 s, the second written from 8 s, as the first dissolves, and gone a second before the
 * morph begins. Tried before: "So many worlds…" and "…yet one horizon", then "There are many worlds…"
 * and "…and yet they share the one horizon", which didn't roll off the tongue.
 */
const LINES: Words[] = [
  { text: 'There are so many worlds…', corner: 'top-left', write: [1.5, 5.5], leave: [7.8, 9] },
  { text: '…and yet they share the same sky', corner: 'bottom-right', write: [8, 11.1], leave: [MORPH - 1.6, MORPH - 0.3] },
]
/** The lines' size against the fonts' own sizes below. */
const SCALE = 0.7
/** How wide each sweep's soft edge is, as a share of the line's width. */
const FEATHER = 0.12
/** The margin from the screen's edges. */
const MARGIN = { x: WIDTH * 0.05, y: HEIGHT * 0.07 }

function useFont(font: Font) {
  const [handle] = useState(() => delayRender(`font ${font.family}`))
  useEffect(() => {
    const face = new FontFace(font.family, `url(${staticFile(font.file)})`, font.weight ? { weight: String(font.weight) } : {})
    face.load().then((loaded) => {
      document.fonts.add(loaded)
      continueRender(handle)
    })
  }, [font, handle])
}

const sweep = { easing: Easing.inOut(Easing.sin), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
/** A sweep's edge, from just before the line to just past it, so it starts and ends clean. */
const edgeOf = (p: number) => -FEATHER + p * (1 + 2 * FEATHER)

/** Sparks off a sweep's edge: each born where the edge was, drifting up and out, fading. */
function Sparks({ id, span, t }: { id: string; span: number[]; t: number }) {
  return Array.from({ length: 36 }, (_, i) => {
    const born = span[0] + (i / 36) * (span[1] - span[0])
    const age = (t - born) / 1.1
    if (age < 0 || age > 1) return null
    const at = edgeOf(interpolate(born, span, [0, 1], sweep)) + FEATHER / 2
    const r = (k: string) => random(`${k}${id}${i}`)
    const x = at * 100 + (r('x') - 0.5) * 3 + age * (r('dx') - 0.3) * 8
    const y = 50 + (r('y') - 0.5) * 60 - age * (30 + r('dy') * 60)
    const size = 6 + r('s') * 8
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: `${x}%`,
          top: `${y}%`,
          width: size,
          height: size,
          borderRadius: '50%',
          background: '#fff3d6',
          boxShadow: '0 0 16px 6px rgba(255, 214, 140, 0.75)',
          opacity: (1 - age) ** 1.5,
        }}
      />
    )
  })
}

/** The glow riding a sweep's edge while it moves. */
function Glow({ edge, p, size }: { edge: number; p: number; size: number }) {
  if (p <= 0 || p >= 1) return null
  return (
    <div
      style={{
        position: 'absolute',
        left: `${edge * 100}%`,
        top: '50%',
        width: size * 1.6,
        height: size * 1.6,
        transform: 'translate(-60%, -50%)',
        background: 'radial-gradient(circle, rgba(255, 236, 190, 0.75) 0%, rgba(255, 200, 120, 0.25) 35%, rgba(255, 200, 120, 0) 70%)',
        mixBlendMode: 'screen',
        opacity: Math.sin(p * Math.PI) ** 0.5,
      }}
    />
  )
}

function Line({ text, corner, write, leave, font, size, t }: Words & { font: Font; size: number; t: number }) {
  if (t < write[0] || t > leave[1]) return null
  const wrote = interpolate(t, write, [0, 1], sweep)
  const shown = edgeOf(wrote)
  // Seen up to the edge writing it.
  const mask = `linear-gradient(90deg, black ${(shown - FEATHER) * 100}%, transparent ${shown * 100}%)`
  // Then it dissolves as a whole: blurring, fading and drifting up a little.
  const away = interpolate(t, leave, [0, 1], { easing: Easing.in(Easing.quad), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const place = corner === 'top-left' ? { left: MARGIN.x, top: MARGIN.y } : { right: MARGIN.x, bottom: MARGIN.y }
  return (
    <div style={{ position: 'absolute', ...place }}>
      <div
        style={{
          position: 'relative',
          opacity: 1 - away,
          filter: away > 0 ? `blur(${away * size * 0.25}px)` : undefined,
          transform: `translateY(${-away * size * 0.2}px) scale(${1 + away * 0.04})`,
        }}
      >
        <div
          style={{
            fontFamily: `'${font.family}'`,
            fontWeight: font.weight ?? 400,
            fontSize: size,
            letterSpacing: font.spacing,
            textTransform: font.caps ? 'uppercase' : undefined,
            lineHeight: 1.3,
            padding: '0 0.3em',
            color: '#fff6e6',
            whiteSpace: 'nowrap',
            // A warm glow close round the letters, so they read on snow as well as at night, and a
            // soft dark shadow under it.
            textShadow: [
              '0 0 4px rgba(255, 196, 120, 0.95)',
              '0 0 14px rgba(255, 170, 80, 0.8)',
              '0 0 36px rgba(255, 150, 60, 0.5)',
              '0 3px 22px rgba(40, 18, 0, 0.6)',
            ].join(', '),
            maskImage: mask,
            WebkitMaskImage: mask,
          }}
        >
          {text}
        </div>
        <Glow edge={shown} p={wrote} size={size} />
        <Sparks id={`w${text}`} span={write} t={t} />
      </div>
    </div>
  )
}

/** The two lines over the flick and the end. */
export function HorizonLine({ font }: { font: Font }) {
  useFont(font)
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const t = frame / fps
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {LINES.map((line) => <Line key={line.text} {...line} font={font} size={font.size * SCALE} t={t} />)}
    </AbsoluteFill>
  )
}
