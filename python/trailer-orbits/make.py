# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["numpy", "opencv-python-headless", "ultralytics"]
# ///
"""
Where the woman of each pair stands in each frame of the trailer's orbit clips (docs/showcase-plans.md,
the montage's orbit flick), so the flick can frame each clip on her and she stays the same size,
height and place across its cuts: every orbit goes round her side, so she's the one in view all
the way (2026-12-11, the owner's pick). A small pose model (YOLO11n-pose, fetched by ultralytics
on first run, ~6 MB) finds the people; she's the one on the left in the first frames (every front
view has her there) and on the right in the last (the backs), followed from each end by the
colours of her clothes and how far she moved since the frame before, as the two cross mid-turn;
where the two ways disagree, the box more like her at both ends. A frame whose middle jumps away
from those around it is dropped, as a slip onto the other one. Per frame, as fractions of the
clip's height (x of its width):

  x        her middle: her shoulders' midpoint, or her box's middle where they aren't found
  size     her head height: from her box's top (the top of her head) down to her shoulders, the
           same from any side; where the frame cuts her head off, her shoulders' width stands in,
           by the clip's usual ratio of the two
  shoulder the height of her shoulders

each smoothed over 9 frames, gaps filled from the frames either side.

  uv run python/trailer-orbits/make.py trailer/src/beats/orbitFramingClose.json trailer/assets/orbits/close/<name>.mp4 …

and with --check <folder>, a contact sheet per clip with her box drawn, to look at.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO

model = YOLO('yolo11n-pose.pt')
SHOULDERS = [5, 6]


def fill(series: np.ndarray) -> np.ndarray:
    """Gaps filled from the frames either side, then a 9-frame moving average."""
    known = ~np.isnan(series)
    filled = np.interp(np.arange(len(series)), np.flatnonzero(known), series[known])
    return np.convolve(np.pad(filled, 4, mode='edge'), np.ones(9) / 9, mode='valid')


def colours(frame: np.ndarray, box: np.ndarray) -> np.ndarray:
    """Hue, saturation and brightness of what's in the box, as a normalised histogram (brightness
    too, as at night hue alone took a light shirt for a dark cloak)."""
    x0, y0, x1, y1 = box.astype(int)
    hsv = cv2.cvtColor(frame[max(y0, 0):y1, max(x0, 0):x1], cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1, 2], None, [18, 4, 8], [0, 180, 0, 256, 0, 256])
    return cv2.normalize(hist, hist).flatten()


def track(frames: list[dict], order: range, side: str) -> list[int | None]:
    """Her box in each frame, going through them in this order: the first frames' left of the two
    largest (side 'left', the front views) or right (side 'right', the back views), then the box
    most like her colours there and nearest where she last was."""
    picks: list[int | None] = [None] * len(frames)
    hers: list[np.ndarray] = []
    last_x: float | None = None
    for step, i in enumerate(order):
        f = frames[i]
        if not len(f['boxes']):
            continue
        centres = (f['boxes'][:, 0] + f['boxes'][:, 2]) / 2 / f['w']
        if step < 6:
            pick = int(np.argmin(centres[:2]) if side == 'left' else np.argmax(centres[:2]))
        else:
            # Her colours at that end, not the last few, so one wrong pick doesn't carry on.
            reference = np.mean(hers[:6], axis=0)
            likeness = np.array([cv2.compareHist(reference, c, cv2.HISTCMP_CORREL) for c in f['colours']])
            moved = np.abs(centres - last_x) if last_x is not None else np.zeros(len(centres))
            pick = int(np.argmax(likeness - 2 * moved))
            if likeness[pick] < 0.3:
                continue
        picks[i] = pick
        hers.append(f['colours'][pick])
        last_x = centres[pick]
    return picks


def measure(path: str, check: Path | None) -> dict[str, list[float]]:
    video = cv2.VideoCapture(path)
    frames: list[dict] = []
    thumbs: list[np.ndarray] = []
    while True:
        ok, frame = video.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        result = model(frame, verbose=False, conf=0.25)[0]
        boxes = result.boxes.xyxy.cpu().numpy() if result.boxes is not None else np.zeros((0, 4))
        points = result.keypoints.data.cpu().numpy() if result.keypoints is not None else np.zeros((0, 17, 3))
        keep = np.argsort(-(boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1]))[:3]
        boxes, points = boxes[keep], points[keep]
        frames.append({'w': w, 'h': h, 'boxes': boxes, 'points': points, 'colours': [colours(frame, b) for b in boxes]})
        if check is not None and len(frames) % 10 == 1:
            thumbs.append(frame.copy())
    # She's on the left at the start (the front views) and on the right at the end (the backs), and
    # the two cross mid-turn: followed from each end, and where they disagree, the box more like her
    # at both ends (2026-12-11: from the start alone, the tavern's box stayed on him after they crossed).
    n = len(frames)
    ahead = track(frames, range(n), 'left')
    behind = track(frames, range(n - 1, -1, -1), 'right')
    start = np.mean([frames[i]['colours'][ahead[i]] for i in range(min(6, n)) if ahead[i] is not None], axis=0)
    end = np.mean([frames[i]['colours'][behind[i]] for i in range(n - 1, max(n - 7, -1), -1) if behind[i] is not None], axis=0)
    picks: list[int | None] = []
    for f, a_, b_ in zip(frames, ahead, behind):
        if a_ == b_ or b_ is None:
            picks.append(a_)
        elif a_ is None:
            picks.append(b_)
        else:
            both_ends = [cv2.compareHist(start, f['colours'][k], cv2.HISTCMP_CORREL) +
                         cv2.compareHist(end, f['colours'][k], cv2.HISTCMP_CORREL) for k in (a_, b_)]
            picks.append(a_ if both_ends[0] >= both_ends[1] else b_)
    rows: list[tuple[float, ...]] = []
    for f, pick in zip(frames, picks):
        h, w, boxes = f['h'], f['w'], f['boxes']
        if pick is None:
            rows.append((np.nan, np.nan, np.nan, np.nan))
            continue
        box, p = boxes[pick], f['points'][pick]
        found = (p[SHOULDERS, 2] > 0.3).all()
        x = p[SHOULDERS, 0].mean() / w if found else (box[0] + box[2]) / 2 / w
        shoulder = p[SHOULDERS, 1].mean() if found else np.nan
        rows.append((
            x,
            (shoulder - box[1]) / h if found and box[1] > 2 else np.nan,
            abs(p[SHOULDERS[0], 0] - p[SHOULDERS[1], 0]) / h if found else np.nan,
            shoulder / h,
        ))
    sheet = []
    for t, thumb in enumerate(thumbs):
        pick = picks[t * 10]
        if pick is not None:
            x0, y0, x1, y1 = frames[t * 10]['boxes'][pick].astype(int)
            cv2.rectangle(thumb, (x0, y0), (x1, y1), (0, 255, 255), 6)
        sheet.append(cv2.resize(thumb, (288, 192)))
    if check is not None:
        while len(sheet) % 5:
            sheet.append(np.zeros_like(sheet[0]))
        grid = np.vstack([np.hstack(sheet[r:r + 5]) for r in range(0, len(sheet), 5)])
        cv2.imwrite(str(check / f'{Path(path).stem}.png'), grid)
    data = np.array(rows)
    # A few frames on the wrong one where the two overlap show as a jump away from the frames around
    # them: dropped, and filled from either side like any gap.
    x = data[:, 0]
    around = np.array([np.nanmedian(x[max(0, i - 15):i + 16]) for i in range(len(x))])
    slips = np.abs(x - around) > 0.05
    data[slips, :4] = np.nan
    print(f'{Path(path).stem}: {slips.sum()} frames dropped as slips', file=sys.stderr)
    head, width = data[:, 1], data[:, 2]
    # Where her head is cut off, its height from her shoulders' width, by this clip's usual ratio
    # between the two (the width shrinks side-on, so it's only the stand-in).
    both = ~np.isnan(head) & ~np.isnan(width)
    size = np.where(np.isnan(head), width * np.median(head[both] / width[both]), head)
    print(f'{Path(path).stem}: her found {(~np.isnan(data[:, 0])).sum()}/{len(data)}, '
          f'head {(~np.isnan(head)).sum()}, with the width {(~np.isnan(size)).sum()}', file=sys.stderr)
    out = {}
    for name, series in [('x', data[:, 0]), ('size', size), ('shoulder', data[:, 3])]:
        smooth = fill(series)
        out[name] = [round(float(v), 4) for v in smooth]
        print(f'  {name}: {smooth.min():.3f}–{smooth.max():.3f}', file=sys.stderr)
    return out


args = sys.argv[1:]
check = None
if '--check' in args:
    at = args.index('--check')
    check = Path(args[at + 1])
    check.mkdir(parents=True, exist_ok=True)
    del args[at:at + 2]
Path(args[0]).write_text(json.dumps({Path(p).stem: measure(p, check) for p in args[1:]}) + '\n')
