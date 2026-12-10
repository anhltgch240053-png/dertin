# Data and storage

Home for: the domain types, the data file, sample profiles, validation and migrations.
Related: [ARCHITECTURE](ARCHITECTURE.md) for the IPC channels that read and write this data.
Back to the [index](../CLAUDE.md).

Status: the types in §2 marked **Implemented** exist in `src/lib/types.ts`. Everything about the data file
is **Planned (`onboarding-profile`)**; the other branches add their own collections as listed.
If this page and the code differ, the code wins: fix this page in the same PR.

## 1. Where the files are

Electron's `app.getPath('userData')`:

| System | `userData` folder |
|---|---|
| Windows | `%APPDATA%\PawMatch` |
| macOS | `~/Library/Application Support/PawMatch` |
| Linux | `~/.config/PawMatch` |

| File in `userData` | What it is |
|---|---|
| `pawmatch-data.json` | All user data (§3) |
| `pawmatch-data.json.tmp` | Written first, then renamed over the real file. Only exists for a moment |
| `pawmatch-data.corrupt-<timestamp>.json` | A damaged file the app kept (§5) |
| `photos/<uuid>.<png\|jpg\|webp>` | Pet photos copied in by `photo:pick` |

Shipped read-only with the app: `electron/seed/profiles.json` (sample owners, PRD decision P1).

**Careful:** `npm run dev` and an installed PawMatch use the same folder, so testing in development
changes your real data. E2E tests must start Electron with a temporary `--user-data-dir`.

## 2. Domain types (`src/lib/types.ts`)

Add a field here first, then use it in a feature (comment at the top of `types.ts`).

### 2.1 Implemented

```ts
type Species = 'dog' | 'cat' | 'rabbit' | 'bird' | 'other';

interface Pet { id: string; name: string; species: Species; breed?: string;
  ageYears: number; size: 'S' | 'M' | 'L'; energy: 1 | 2 | 3 | 4 | 5 }

interface OwnerProfile { id: string; displayName: string; city: string; bio?: string;
  interests: string[]; pets: Pet[] }

interface Match { id: string; profileIds: [string, string]; createdAt: string }

interface Playdate { id: string; matchId: string; activity: string; place: string; startsAt: string }

interface ChatMessage { role: 'user' | 'assistant'; content: string }   // PawPal only

type Route = 'discover' | 'matches' | 'chat' | 'playdates' | 'profile';
```

`ChatMessage` is the **PawPal** conversation. It is never stored and is not a chat between owners.

### 2.2 Planned additions

| Type / field | Branch | Purpose |
|---|---|---|
| `Pet.photoId?: string` | `onboarding-profile` | File name in `photos/`, without the folder |
| `SampleProfile = OwnerProfile & { sample: true; likesYou: boolean; cannedReplies: string[] }` | `onboarding-profile` | Seed data (PRD P1). `likesYou` and `cannedReplies` are never sent to the renderer |
| `Swipe { profileId: string; decision: 'like' \| 'pass'; seq: number; createdAt: string }` | `discover-swipe` | One per profile. `seq` orders Undo |
| `DeckFilter { species?: Species; city?: string; interest?: string }` | `discover-swipe` | Saved between sessions |
| `MatchSummary = Match & { other: OwnerProfile; score: number; lastMessage?: Message }` | `matches-chat` | For the match grid |
| `Message { id: string; matchId: string; from: 'me' \| 'them'; text: string; sentAt: string }` | `matches-chat` | Chat between owners. Named `Message`, not `ChatMessage`, to avoid confusion with PawPal |
| `Playdate.status: 'planned' \| 'cancelled'`, `Playdate.createdAt`, `Playdate.remindedAt?` | `playdates` | "Upcoming / past" is computed from `startsAt`, not stored |

Rules for all types:

- IDs are `crypto.randomUUID()` strings, created in main. Sample profile IDs are fixed (`sample-01`…).
- Times are ISO 8601 strings in UTC (`2026-12-10T09:30:00.000Z`). The UI shows local time, Vietnamese format.
- `Match.profileIds` is always `[myProfileId, otherProfileId]` in that order in v1.0.

## 3. The data file

```jsonc
{
  "schemaVersion": 1,
  "profile": { /* OwnerProfile | null */ },
  "settings": { "deckFilter": {} },
  "swipes": [ /* Swipe[] */ ],
  "matches": [ /* Match[] */ ],
  "messages": [ /* Message[] */ ],
  "playdates": [ /* Playdate[] */ ]
}
```

```mermaid
erDiagram
    PROFILE ||--|{ PET : has
    SAMPLE_PROFILE ||--|{ PET : has
    SAMPLE_PROFILE ||--o| SWIPE : "at most one"
    SAMPLE_PROFILE ||--o| MATCH : "at most one"
    MATCH ||--o{ MESSAGE : contains
    MATCH ||--o{ PLAYDATE : schedules
```

Sample profiles are **not** copied into the data file; they are read from the seed at each launch.
Swipes and matches refer to them by ID. If a seed profile is removed in a new version, its swipes are
ignored and its match is shown as "Hồ sơ không còn" (not deleted).

Design points:

1. **No "deck" is stored.** The deck = sample profiles with no swipe, filtered, then sorted in the renderer
   by `compatibilityScore()`.
2. **One swipe per profile.** `swipe:record` refuses a second one (`ALREADY_DECIDED`).
3. **Undo uses `seq`, not `createdAt`.** The computer's clock can change.
4. **Deleting a match cascades in code**: its messages are deleted and its future playdates set to
   `cancelled`, in the same write.

### 3.1 Actions

| Action | Effect on the file | Branch |
|---|---|---|
| Save profile | Replace `profile` | `onboarding-profile` |
| Reset | Write an empty file (`profile: null`), delete `photos/` | `onboarding-profile` |
| Swipe | Append `Swipe`; if like and `likesYou`, append `Match` | `discover-swipe` |
| Undo | Remove the swipe with highest `seq`; remove its match if that match has no messages or playdates, else `NOTHING_TO_UNDO` | `discover-swipe` |
| Reshuffle | Remove all `pass` swipes | `discover-swipe` |
| Unmatch | Remove the match and its messages; cancel its future playdates. The swipe stays, so the profile does not return | `matches-chat` |
| Send message | Append `Message` (`from: 'me'`). For a sample profile, main appends one canned reply (`from: 'them'`) 1–3 s later | `matches-chat` |
| Create / cancel playdate | Append, or set `status: 'cancelled'` | `playdates` |
| Reminder sent | Set `remindedAt` so it is not sent twice | `playdates` |

### 3.2 Writing safely

1. All writes go through one function in `store.cjs`, one at a time (a simple promise queue).
2. Write `pawmatch-data.json.tmp`, then rename it over the real file. A crash leaves either the old or
   the new file, never half of one.
3. Keep the parsed data in memory; read the file only at launch.

## 4. Validation (in main, on every write)

The renderer is not trusted (see [SECURITY_AND_OS](SECURITY_AND_OS.md) §2.3). Anything else → `BAD_INPUT`.

| Field | Accepted |
|---|---|
| `displayName` | 1–40 chars after trim |
| `city` | 1–60 chars after trim |
| `bio` | 0–300 chars |
| `interests` | 0–10 items, each 1–30 chars, duplicates removed (case-insensitive) |
| `pets` | 1–5 items |
| `Pet.name` | 1–30 chars; `species` in the `Species` list; `ageYears` 0–30 (decimals allowed); `size` S/M/L; `energy` integer 1–5 |
| photo | PNG, JPEG or WebP by file signature (not by extension), ≤ 2 MB |
| `decision` | exactly `'like'` or `'pass'` |
| `profileId`, `matchId`, playdate `id` | must exist |
| message `text` | 1–1 000 chars after trim |
| `activity` | 1–60 chars; `place` 1–120 chars |
| `startsAt` | valid ISO time, in the future, at most 1 year ahead |

Text is stored as plain text and shown with React (which escapes it). Never use `dangerouslySetInnerHTML`.

## 5. When the data file is damaged

1. `JSON.parse` fails, or `schemaVersion` is missing → the file is damaged.
2. Rename it to `pawmatch-data.corrupt-<timestamp>.json`. Never delete it.
3. Start with an empty file; the app opens onboarding and shows where the old file is.

A `schemaVersion` **higher** than the app knows is **not** damage: show an error and quit without
touching the file (the user opened an older app version).

## 6. Changing the schema

v1.0 is `schemaVersion: 1`. For every later change:

1. Increase `schemaVersion` by one.
2. Add a migration function `migrate_N_to_N1(data)` in `store.cjs`; run them in order at launch, before
   anything else reads the data.
3. Add a unit test that loads a file of the old version and checks nothing is lost.

## 7. Sample profiles (`electron/seed/profiles.json`)

| Rule | Value |
|---|---|
| Count | 24–30, spread over Hà Nội, TP. Hồ Chí Minh, Đà Nẵng |
| Species | All five `Species` values appear; dogs and cats are the majority |
| `likesYou` | About 60 % `true`, so a demo user matches within ~10 swipes (PRD §8) |
| `cannedReplies` | 3–5 friendly Vietnamese lines each; replies cycle in order |
| Names, photos | Invented. No real people, no photos of real people |
| Label | The UI shows a "Hồ sơ mẫu" chip on every sample card and chat |

## 8. What leaves the computer

| Data | Where to | When |
|---|---|---|
| PawPal conversation (last 20 messages) | Anthropic API | Only when the user sends a PawPal question and a key is set |
| For suggestions: pets' species, age, size, energy, shared interests, city | Anthropic API | Only when the user presses a suggestion button |
| Everything else in §3 | Nowhere | — |

Owner names, chat messages between owners and photos are **never** sent to the AI.
