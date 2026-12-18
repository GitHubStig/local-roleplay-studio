<!--
The head finder's question for one person or creature of a Look, by its name and identity, to the
Qwen3-VL in Qwen-Image 2.1 (`server/heads/`): where its head is, for the face pass to repaint, and
which way it's turned, for the face pass to take the view of its sheet nearest that turn (ADR 0045);
to which side is asked apart (`side.md`). "The head of", as when it was worded for a thing too
("Locate Kael: for a person, the head only; for a thing, all of it") mflux boxed the chest or the
whole body on 5 heads of 12 (docs/bench/reference-sheets/2026-12-18/). A thing has `find-thing.md`.

Values: who (the Subject's identity, which starts with its name)
-->

Locate the head of {{who}} in the picture: the face and the hair only, not the neck, shoulders or body. Answer with JSON only: a list, one object per one found, each {"label": who it is, "bbox_2d": [x1, y1, x2, y2] in coordinates from 0 to 1000, "facing": which way it's turned as seen in the picture, one of "front", "three-quarter left", "profile left", "three-quarter right", "profile right"}.
