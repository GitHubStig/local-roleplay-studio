<!--
The head finder's second question for one Subject (`find`, `server/heads/heads.ts`), asked with
`find.md` in one load: where its nose and the ear that shows most are, as `find.md`'s `facing` says
left for right on nearly half the heads, and the side a head faces is read from these instead.
`find.md`'s words with the two points added, and a question of its own because its boxes came out
looser, on the Mac's mflux once a whole body: only the side is taken from it
(docs/bench/reference-sheets/2026-12-18/).

Values: who (the Subject's identity, which starts with its name)
-->

Locate {{who}} in the picture: for a person or creature, the head only (the face and the hair, not the neck, shoulders or body); for a thing, all of it. Answer with JSON only: a list, one object per one found, each {"label": who it is, "bbox_2d": [x1, y1, x2, y2] in coordinates from 0 to 1000, "facing": which way it's turned as seen in the picture, one of "front", "three-quarter left", "profile left", "three-quarter right", "profile right", "nose": [x, y] the tip of the nose in the same coordinates, "ear": [x, y] the ear that shows most, in the same coordinates, or null if neither shows}.
