/**
 * A capture played in pieces: each piece a span of the capture, in its own seconds, at a speed of its
 * own (typing sped up, a wait held at real time), one after another. A capture's marks (keys, clicks)
 * are mapped through it, so a sound or the pointer lands on the frame that shows them at any speed.
 */
export interface Piece {
  /** Seconds into the capture. */
  from: number
  to: number
  /** How many times real time: 2 plays it twice as fast. 1 if left out. */
  rate?: number
}

export const pieceSeconds = (p: Piece) => (p.to - p.from) / (p.rate ?? 1)

export const piecesSeconds = (pieces: Piece[]) => pieces.reduce((sum, p) => sum + pieceSeconds(p), 0)

/** When (seconds into the shot) a moment of the capture is shown, or undefined if it's cut out. */
export function shownAt(pieces: Piece[], t: number): number | undefined {
  let start = 0
  for (const p of pieces) {
    if (t >= p.from && t < p.to) return start + (t - p.from) / (p.rate ?? 1)
    start += pieceSeconds(p)
  }
  return undefined
}

/** Which moment of the capture shows at a second of the shot (the last frame once it's over). */
export function captureAt(pieces: Piece[], s: number): number {
  let start = 0
  for (const p of pieces) {
    const length = pieceSeconds(p)
    if (s < start + length) return p.from + (s - start) * (p.rate ?? 1)
    start += length
  }
  const last = pieces[pieces.length - 1]
  return last ? last.to : 0
}
