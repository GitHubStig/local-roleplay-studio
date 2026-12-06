# Roleplay redesign plans

A new kind of Roleplay that answers what playing the example Scenarios ran into, beside the one-on-one Roleplay rather than replacing it. Drafted 2026-12-04 (the owner and Claude, the Mac), right after the examples were finished, so the problems are fresh; **built after the trailer** ([showcase-plans.md](showcase-plans.md)), whose main story is the tavern, a duet the app does well today. A plan in stages, updated as it goes; nothing here is decided until stage 0 says so, except what's marked as decided. Built on a branch of its own, in a worktree, once the Roleplay has been separated from the code it shares (below), so the one-on-one Roleplay can't be changed by it (the owner, 2026-12-06).

## Why

Each problem below was seen in play, tried with a Scenario's wording first, and recorded with what the wording could and couldn't do in [research/roleplay-in-play.md](research/roleplay-in-play.md) (the headings there are the evidence). In short:

- **Only the Character acts.** When the Character dies or is left behind, the story stops (the camp's Danny narrating his own coma; Saint Peter at his gate). The others hardly speak, and when they do it's inside the Character's actions, sometimes voiced as the Character (Lieutenant Hale, Hana). The player's own move isn't a Frame ("I see a crashed spacecraft").
- **The Character waits for the player.** Deadlines that are Truths pass with nothing happening (Area 51's four o'clock, the tavern's dawn); what presses from outside arrives only when the player brings it in.
- **Time and state live only in the conversation.** The clock, who's where and what's been found are whatever the Text Model remembers.
- **The judge sees too little.** It reads only the Truths and the last Reply: a Truth about a time to come reads as now (Area 51's gate, 8 of 8 refused), it can't see who's present (Duchess, 5 of 5 refused; Ned at the reef, 2026-12-04), and it reads a Truth too widely (a crashed spacecraft, a beheading).
- **The Character knows everyone's Background.** Discoveries are spoiled (Hank speaking of "the wreckage" before anyone went down), and Elara thought of Silas Crane at a crane on a seal.
- **Secrets are lost or kept forever.** The Cast sums a Background up and drops a rule written there (Saint Peter, Kenji, Vivian), so rules had to become Truths every player can read; and a Character with a secret deflects every question unless the secret is written out and they have a Goal to tell it (Abel: 0 of 5 without the Goal, 3 of 3 with it; Nerys: 0 of 6 mid-fight, 2026-12-04).
- **The opening can't include the player's person**, so an Opening that writes the player's entrance is read as background (the tavern, 3 of 3).
- **Nothing ends.** A Goal reached, the Character goes on replying.
- **Pictures miss people the story is about.** A hidden Person left out of the Look (Area 51's Guest, 2026-12-01), and one in the Look but cut as the fourth name shown (the capsule, 2026-12-04), now drawn with four identities to a picture ([research/people-in-pictures.md](research/people-in-pictures.md)); a redesign that knows who's present helps both.

## What it should keep

- The one-on-one Roleplay as it is, for companions and romances (the tavern, The Last Train), and the new kind beside it; the Scenario, or Start, picks.
- Everything that carries over: the Scenario and its People, the Cast review, the Look and reference sheets, the judge and Limits, the Art Agent (which already pictures the player's move), Suggest, voices and music, Undo and Restart. Shared code, not a second copy (the owner, 2026-11-22: "sharing what it can with a Roleplay"), but shared by moving it out of the Roleplay first, never by extending the Roleplay's own code for the new kind (the owner, 2026-12-06: "we shouldn't have to reuse or extend too much unless we know for sure it won't affect the old mode").
- One Text Model for every job, and workarounds only for failures seen in a bench or in play, cheap and removable (AGENTS.md).

## Open decisions, for stage 0

To grill with the owner, then record in an ADR:

1. **A mode of Roleplay, or a new kind of Session?** Decided 2026-12-06: **a new kind of Session**, a fourth beside the Chain, the Storyboard and the Roleplay, with its own folders (`server/tale/`, `web/src/tale/`, `server/prompts/tale/`), routes, jobs and Session type. A mode would put a branch on it through every file of `server/roleplay/`, which is what keeping the one-on-one Roleplay safe rules out; the audit below found the Roleplay already separate enough for a kind of its own.
2. **Its name: Tale.** Not v1/v2, which says the one-on-one kind is obsolete when it's the better one for companions and romances; and **Roleplay stays the one-on-one kind's name**, as that's what "roleplay" means to the local-model players the app is for (SillyTavern's character cards; the owner, 2026-12-04). Not "adventure": not every story is one (the owner). The owner's leaning: **Narration**, which today is a Chain's term for the terse list of what an Action changed, a change list more than a narration; freeing it means renaming the Chain's term (to "Changes", say), about a hundred uses and the stored `narration` field, so a migration ([ADR 0041](adr/0041-data-files-are-versioned-and-migrated.md)). Also weighed: a *Narrated Roleplay* (honest, but keeps the word the new kind is meant to leave), a *Game Master* Session, an *Open-ended adventure* (long, and "adventure" again). Brainstormed 2026-12-06: *Story mode* (out: CONTEXT.md avoids it for the Roleplay), *Saga* (promises an epic), *Living story* (two words, a slogan), *Worldplay* (reads as a typo of "wordplay"), *Storyworld* (names the world, more a Scenario than a Session), *Ensemble* (pairs with the duet, but says only that there are many people), *Chronicle* (a narrated account in time order, which the clock suits; a little historical), *Campaign* (a tabletop word, but long and many sittings), *Drama*, *Storyteller* (names the narrator, not the Session). Decided 2026-12-06: **Tale** (the owner, over Chronicle, Storyline, Ballad, Legend and Narrative, offered when Tale seemed short): a tale is told by a narrator, fits any genre, and ends, and the word isn't used in the app yet. Into CONTEXT.md once its terms settle.
3. **The Reply's shape.** A narrator's account of what happens, then lines by any of the People who speak, each with its speaker; whose Thoughts are shown (none, the speaker's, or the narrator's aside); and how long a Reply is.
4. **Whose eyes.** Third person throughout, or second person to the player ("you"), and whether the player's own move is told back as part of the Frame.
5. **One narrator call, not a model session per character, and how it's cached.** Some implementations give each character its own Text Model session, which keeps what each knows apart; but each character's own system prompt and history defeats the prompt cache (Ollama and llama.cpp reuse a cache only for the longest matching start of the prompt), so every speaker's whole conversation is read again each turn, then generated in turn: several times slower per Reply on one local model (not measured), or more memory for a cache each. A single narrator doesn't solve secrets either: it plays everyone, so it knows them all, as the one-on-one Character leaks now (the owner, 2026-12-04). Ways to bench, together: (a) **the prompt's start fixed and what changes put last**: the system prompt, the Scenario and the history first; lore, the clock, who's present and the latest message at the end, so each turn reads only the new tail; (b) **a lorebook**, SillyTavern's World Info: a Scenario's People, secrets, places and rules as entries, each with trigger words, put in (at the end, per (a)) only while the story touches them, so a secret isn't in front of the model until it's needed and the prompt stays small ([the thread that raised it](https://www.reddit.com/r/SillyTavernAI/comments/1fh8886/how_do_you_rp_text_adventure_with_sillytavern/)); (c) **short private calls**: where a Person must decide something only they know (whether Vic tells what's in box 417), one small call with that Person's knowledge, a summary and the latest exchange, cheap without a cache, the narrator still writing the Reply; (d) **a rolling summary** of older exchanges at a fixed point, which long stories need anyway (open thread "Long Roleplays"); and last, (e) per-character sessions with saved caches (llama.cpp's slot save and restore, MLX's prompt cache files, Ollama's parallel slots), only if the rest leaks.
6. **State as data.** Which of these the app keeps, rather than the conversation: the story's clock (each Reply saying how much time passed), where each Person is and whether they're present, what each Person knows of the others, what's been found, and the Goals with any deadline. Kept small: only what play has shown a model losing.
7. **Things that happen on their own.** A Truth with a time ("at four the gate is locked", "his crew comes ashore at dawn") triggered by the clock, so the world moves without the player; or left to the narrator, told the time.
8. **Secrets.** A Person's rules and secrets kept as written, given to the narrator only, never summed up by the Cast, and shown to the player only once found out; and what each Person knows of the others, so no one knows what they couldn't.
9. **The judge given where the story stands**: the clock, who's present and where, beside the Truths.
10. **An End.** The player asks for it (or it's offered once a Goal is reached or missed); the narrator writes an epilogue Frame, and the end-credits song plays over it ([research/example-scenarios.md](research/example-scenarios.md#an-end)).
11. **Voices**: a voice per speaking Person and one for the narrator, and what the Score follows.
12. **The screen.** How narration and several speakers read in a Frame, on a phone too, and how the clock and who's present are shown.

## Before stage 0: separating the Roleplay

Audited 2026-12-06 (the Mac, main at 4f1fa0b), so the new kind can be built without touching the one-on-one Roleplay.

**Already its own.** The Roleplay has its folders (`server/roleplay/`, `web/src/roleplay/`, `server/prompts/roleplay/`), its routes (`roleplayRoutes`), its jobs (`runRoleplayJob`, `checkRoleplayJob`) and its type (`RoleplaySession`); a new kind in folders of its own needn't open one of its files.

**Where a new kind would reach it.** About twenty places in shared code branch on `kind === 'roleplay'`, some as a ternary whose other side is another kind's, so a fourth kind would fall into it unseen:

- Silently wrong: `facesOfFrame` (`server/frames.ts`) reads anything not a Roleplay's as a Storyboard Frame, by a cast; `sessionRoutes.ts`'s excerpt (`roleplayExcerpt`) and Restart (`restartRoleplay`); `app.ts` runs any job not a Roleplay's as a Chain's, and keeps the Roleplay's music there (queueing its Cues, "Only a Roleplay has music yet", which machine directs it); `keep.ts` and `sessionParts.ts` know only the Roleplay's Cues.
- Loud (a type error): `video/clipPrompt.ts` imports `exchangeText` from `roleplay/art.ts`; `sheets.ts` and `chain/fromSession.ts` take `StoryboardSession | RoleplaySession`; `shared/events.ts`, `jobKinds.ts` (`score-roleplay`), `shared/session.ts`; `replay.ts`; on the web, `api.ts`, `LookForm`, `SessionPane`'s Cue count, `HomeView`'s excerpt, `ScenarioView`'s kind picker, `App.vue`'s routes, `useCurrentSession`.

**What the new kind would want from inside it.** Free of the Reply's shape: the art helpers (`withNewcomers`, `imageOf`, `leftOut`, `trimFields` in `roleplay/art.ts`), the Score (`music/score.ts`), and the director's `bpmOf` and `cleanCue`. Built on the Reply (`internal`, `actions`, `dialogue`) and its one Character, so the new kind writes its own: `storyText`, `exchangeText`, the director's `musicStory` and `withoutSpeaker`, `voice.ts` (one voice a Session), the judge and Suggest. On the web, `RoleplayView.vue` (1,685 lines) is mostly about 25 shared components and composables, which a new view uses as they are; `MusicTab` and `useMusicPlayer` move out of `web/src/roleplay/` when the new kind needs them.

**The steps, on main**, each changing no behaviour, each checked by `deno task test` and `deno task check`, whose stand-in models make the Roleplay's tests repeatable, and by a Roleplay replay through the app read for anything broken; not by comparing its Replies with a run from before, as Ollama doesn't repeat a reply for the same request and seed ([research/ollama.md](research/ollama.md#the-same-seed-doesnt-give-the-same-reply-2026-12-06-the-mac-ollama-04021), 2026-12-06):

1. **Every branch on the kind exhaustive**: the `kind === 'roleplay' ? … : …` ternaries and casts become a `switch` on the kind ending in `never`, so a fourth kind is a type error everywhere it has to be dealt with. Done 2026-12-06 (99b8b1c), on the server; the web app's checks only choose what a screen shows, and are left.
2. **The Roleplay's wiring out of the shared files**: its music queueing and checks from `app.ts` into `roleplay/`, and the excerpt, Restart and a Frame's story behind a function each kind gives, so the shared files call the Roleplay rather than know about it. Done 2026-12-06: `roleplay/part.ts` builds the Roleplay's routes, job runner and job check from the `AppContext`, which now lends the Text Model choice and the upscaler and video Settings too; `app.ts` keeps only the checks every kind shares (Music on, a Backend for it), and asks whether a Session has sound (`withSound`) rather than whether it's a Roleplay; which jobs a Restart keeps is the Roleplay's (`keptOnRestart`). The excerpt and a Frame's story were already each kind's own function, called from step 1's switches. A Tale will need a `part.ts` of its own, and its case in those switches.
3. ~~**What's free of the Reply moved up**~~ Dropped 2026-12-06 (the owner): the general picture code is already at the top (`look.ts`, `frameBody.ts`, `identity.ts`), and what's left in `roleplay/art.ts` and `roleplay/music/` is the Roleplay's own, typed on its Frames or reading its Cast, but for `cleanScore`, `bpmOf` and `cleanCue`. Moved now, it would be shared before the Tale's Reply is benched, on a guess at what it needs, and every change the Tale made to it would change the Roleplay; so it moves when the Tale needs it, by step 4's rule.
4. **The rule written down**, here and in AGENTS.md while the branch lives: the new kind imports nothing from `server/roleplay/` or `web/src/roleplay/`; what it needs from there moves up first, a commit of its own on main. Done 2026-12-06.

Then the branch (made 2026-12-06), in a worktree beside this one (`../local-roleplay-studio-tale`, on a branch `tale`) with its own `settings.json`, Sessions folder and ports (`PORT=… WEB_PORT=… VOICE_PORT=… deno task dev`), as the Scenario branch had; main merged into it often, so the merge at the end is small.

## From a second opinion

A brief written elsewhere from the owner's description (2026-12-06) added these, beside much the plan has; for stage 0:

- **Who the player plays can change**: a field on each Frame, not part of the Person, so the player can take over another Person after a death or by choice, keeping that Person's knowledge and not the last one's. Cheap once one narrator plays everyone; later, not first.
- **People who join mid-story get ids and sheets**: a Look's Subjects are matched by name today (a Scenario's People have ids), and reference sheets are fixed once the story begins, so a newcomer never gets one. Newcomers already join the Look as they're pictured.
- **The state kept on each Frame** (the clock, who's present, alive or dead), so Undo, which cuts the Frames back, takes the state back with it; no event log.
- **Editing the Look rewrites every pictured Frame's Image Prompt**, which a story whose people change over time may not want.
- Weighed and left for later: a scheduler of timed and conditional events (a Truth with a time, marked as due for the narrator and the judge, may be enough: bench it), tiers of character with promotion (one Person, fields left empty until needed), a store of what each Person knows (who was present at each Frame gets most of it), and slash commands (`/time`, `/play` as controls on the screen rather than a command language).

## Stages

First, **the Roleplay separated** on main, then the branch and its worktree made ([above](#before-stage-0-separating-the-roleplay)).

0. **Decide.** Grill the decisions above with the owner; an ADR for the shape (narrator, state as data, the End), and the name into CONTEXT.md once the terms settle.
1. **Prompt shapes, text only.** A bench of the narrator's Reply on the example Scenarios, through the app's own prompt builders, before any engine work: Gemma 4 26B over seeds 1–8, each call checked for replies that end in whitespace (AGENTS.md); several speakers kept apart, the player's move told, a Person who dies and the story going on. Read [research/text-models.md](research/text-models.md) and the earlier benches first.
2. **State as data**, starting with the clock and who's present, and given to the judge and the Art Agent. Some of it may help the one-on-one Roleplay too (the judge reading a deadline as now); measure there as well.
3. **The engine**: the new Reply, its Frames and jobs, Suggest for it, Undo and Restart; the stored shape versioned and migrated ([ADR 0041](adr/0041-data-files-are-versioned-and-migrated.md)); tests beside each file.
4. **The screen**, checked with `deno task shot` on a computer and a phone.
5. **Voices and music** for several speakers and the narrator.
6. **The End**, with the epilogue Frame and the end-credits song.
7. **Played through the app** on the tests below, from every side, rendered, with what's found recorded and the owner's verdict; then into the design doc, the ADRs, CONTEXT.md and `docs/research/`, and this plan deleted.

## The tests

From the examples, as [research/example-scenarios.md](research/example-scenarios.md#the-narrated-roleplay) lists them, and what each must show:

- **Last Night at Camp Keelar Lake**: the jock dies early, and the story goes on.
- **Area 51**: the guard, the insider and the Guest all speaking; four o'clock arriving on its own.
- **Tranquility Base**: the player's own discovery as the next Frame.
- **The Lighthouse Keeper**: the storm and the sea as more than scenery.
- **The Rain-Soaked Tavern**: dawn and Crane's crew arriving without the player bringing them.
- **The Hollow God and Inside Job**: a fight with four in the room, and a negotiation by phone with someone outside it.
- **Knocking on Heaven's Door**: the story going on after the gate, then an End.
- **A duet or two in the one-on-one Roleplay** (The Last Train, the tavern), to check it plays as well as before.
