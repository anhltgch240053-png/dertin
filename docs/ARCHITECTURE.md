# Architecture

Home for: processes, IPC channels, the PawPal AI integration, technical decisions.
Related: [DATA_SCHEMA](DATA_SCHEMA.md) for the stored data, [SECURITY_AND_OS](SECURITY_AND_OS.md) for hardening.
Back to the [index](../CLAUDE.md).

Status labels: **Implemented** = on `main` today. **Planned (branch)** = to be built on that branch
(see [TEAM](TEAM.md)). **Planned (v2.0)** = after this project.

## 1. Overview

```mermaid
flowchart LR
    subgraph R[Renderer - React 19 + TS, sandboxed, no Node.js]
        UI[src/features/*<br/>pages and widgets]
        LIB[src/lib<br/>types, matching, api.ts]
    end
    PRE[electron/preload.cjs<br/>window.pawmatch]
    subgraph M[Main process - Node.js, CommonJS]
        MAIN[main.cjs<br/>window, IPC handlers]
        STORE[store.cjs<br/>JSON file, validation]
        AI[assistant.cjs<br/>PawPal]
        NOTIF[reminders.cjs<br/>OS notifications]
    end
    FILE[(userData/pawmatch-data.json)]
    SEED[/electron/seed/profiles.json/]
    CLAUDE[(Anthropic API)]

    UI --> LIB
    LIB -->|window.pawmatch| PRE
    PRE -->|ipcRenderer.invoke| MAIN
    MAIN --> STORE --> FILE
    SEED --> STORE
    MAIN --> AI -->|HTTPS, only if key| CLAUDE
    MAIN --> NOTIF
```

| Part | Folder | May do | Must not do |
|---|---|---|---|
| Renderer | `src/` | Draw UI, run pure logic from `src/lib`, call `window.pawmatch` via `api` | Use Node.js, read files, hold the API key, call the network (except the Google Font) |
| Preload | `electron/preload.cjs` | Expose one object, `window.pawmatch`, whose methods call `ipcRenderer.invoke` | Contain logic; expose `ipcRenderer` itself |
| Main | `electron/*.cjs` | Window, data file, Anthropic SDK, notifications | Trust anything the renderer sends |

Today on `main` (**Implemented**): `main.cjs`, `preload.cjs`, `assistant.cjs`, the five placeholder pages,
the sidebar, `AssistantWidget`, `src/lib/matching.ts` and `src/lib/types.ts`.
`store.cjs`, `reminders.cjs` and the seed file are **Planned**.

### 1.1 Code layout and ownership

| Folder | Content | Branch |
|---|---|---|
| `electron/main.cjs`, `preload.cjs` | Window, IPC registration | shared: each branch adds its channels (rule 1 in CLAUDE.md) |
| `electron/store.cjs`, `electron/seed/` | Data file and sample profiles | `onboarding-profile` |
| `electron/assistant.cjs` | PawPal | `ai-assistant` |
| `electron/reminders.cjs` | Playdate reminders | `playdates` |
| `src/lib/types.ts`, `api.ts` | Shared types and bridge | shared, change by PR only |
| `src/lib/matching.ts` | Score, deck order, mutual like | `discover-swipe` |
| `src/lib/chat.ts`, `playdates.ts` | Pure rules for messages and dates | `matches-chat`, `playdates` |
| `src/features/<x>/` | One folder per feature | see [TEAM](TEAM.md) |

Rule: logic that does not need React or Node goes in `src/lib` and has unit tests (CLAUDE.md rule 4).

## 2. Launch sequence

1. `main.cjs` loads `.env` from the project folder if it exists (development only; see
   [SECURITY_AND_OS](SECURITY_AND_OS.md) §3).
2. **Planned (`onboarding-profile`)**: open the data file. If it is damaged, keep it under a new name and
   start fresh (see [DATA_SCHEMA](DATA_SCHEMA.md) §5). Merge sample profiles from the seed file.
3. Register the IPC handlers.
4. Create the window (1200 × 800, minimum 960 × 640) with `contextIsolation`, `sandbox`, no `nodeIntegration`.
   Load the Vite dev server (`VITE_DEV_SERVER_URL`) in development, `dist/index.html` when packaged.
5. **Planned (`playdates`)**: schedule reminders for upcoming playdates.
6. React mounts `App`, which shows Discover (or onboarding if there is no profile).

## 3. IPC: the reply format

The renderer always calls through `api` in `src/lib/api.ts`, which uses `invoke`.

- **Implemented** channels (`assistant:ask`, `app:info`) return their data directly and never throw:
  `assistant.cjs` catches API errors and falls back to offline replies.
- **Planned** data channels return one of two shapes, so errors keep their code across IPC:

```ts
type Result<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string } };
```

| Code | Meaning | What the page should do |
|---|---|---|
| `BAD_INPUT` | A field is missing, wrong type or too long | Programming mistake, or a form the UI should have blocked. Log it |
| `NO_PROFILE` | The user has not finished onboarding | Send the user to Profile |
| `NOT_FOUND` | No such profile, match or playdate | Reload the list |
| `ALREADY_DECIDED` | This profile already has a swipe | Reload the deck |
| `NOTHING_TO_UNDO` | No undoable swipe | Short message |
| `STORE_ERROR` | The data file could not be written | Show "Không lưu được" and keep the user's input on screen |

A handler never throws to the renderer.

## 4. IPC: channels

Every new channel is added in **three places**: `main.cjs` (handler), `preload.cjs` (method) and
`src/lib/api.ts` (type + web fallback). Use the `electron-ipc` skill.

| Channel | `window.pawmatch` method | Request | `data` in reply | Status / branch |
|---|---|---|---|---|
| `app:info` | `getAppInfo()` | none | `{version, aiEnabled}` | **Implemented** |
| `assistant:ask` | `askAssistant(messages)` | `ChatMessage[]` (last 20 kept) | `{reply, source: 'claude' \| 'offline'}` | **Implemented** |
| `profile:get` | `getProfile()` | none | `OwnerProfile \| null` | Planned (`onboarding-profile`) |
| `profile:save` | `saveProfile(p)` | `OwnerProfile` without `id` on first save | `OwnerProfile` | Planned (`onboarding-profile`) |
| `photo:pick` | `pickPetPhoto(petId)` | `petId` | `{photoId, dataUrl}` – main opens the file dialog | Planned (`onboarding-profile`) |
| `photo:get` | `getPetPhoto(photoId)` | `photoId` | `dataUrl` (main reads only from `userData/photos/`) | Planned (`onboarding-profile`) |
| `data:reset` | `resetData()` | none | `{}` | Planned (`onboarding-profile`) |
| `deck:get` | `getDeck(filter)` | `{species?, city?, interest?}` | `OwnerProfile[]` not yet swiped (the renderer sorts by score) | Planned (`discover-swipe`) |
| `swipe:record` | `swipe(profileId, decision)` | `decision: 'like' \| 'pass'` | `{match: Match \| null}` | Planned (`discover-swipe`) |
| `swipe:undo` | `undoSwipe()` | none | `{profileId, decision}` | Planned (`discover-swipe`) |
| `deck:reshuffle` | `reshuffle()` | none | `{restored: number}` (passes cleared) | Planned (`discover-swipe`) |
| `matches:list` | `getMatches()` | none | `MatchSummary[]`, newest first | Planned (`matches-chat`) |
| `match:remove` | `unmatch(matchId)` | `matchId` | `{}` | Planned (`matches-chat`) |
| `messages:list` | `getMessages(matchId)` | `matchId` | `Message[]` oldest first | Planned (`matches-chat`) |
| `messages:send` | `sendMessage(matchId, text)` | 1–1 000 chars after trim | `Message` | Planned (`matches-chat`) |
| `playdates:list` | `getPlaydates()` | none | `Playdate[]` | Planned (`playdates`) |
| `playdate:create` | `createPlaydate(p)` | `{matchId, activity, place, startsAt}` | `Playdate` | Planned (`playdates`) |
| `playdate:cancel` | `cancelPlaydate(id)` | `id` | `Playdate` | Planned (`playdates`) |
| `assistant:suggest` | `suggest(kind, matchId)` | `kind: 'opener' \| 'activity'` | `{suggestions: string[], source}` | Planned (`ai-assistant`) |

Main → renderer event (Planned, `playdates`): `playdate:reminder` with the `Playdate`, so the page can show
an in-app banner as well as the OS notification. Preload exposes it as
`onPlaydateReminder(cb) → unsubscribe`.

### 4.1 Where the match is decided

`swipe:record` runs in main: it saves the swipe, then applies the same rule that `src/lib/matching.ts`
will export as `isMutualLike(decision, profile)` (Planned, `discover-swipe`): a match is created when the user likes **and** the sample
profile has `likesYou: true` (PRD decision P1). The main process cannot import TypeScript, so the rule is
kept trivially small and has a test on each side. In v2.0 the server decides instead.

### 4.2 Example: like that becomes a match

```mermaid
sequenceDiagram
    participant U as User
    participant D as DiscoverPage
    participant P as preload
    participant M as main.cjs / store.cjs
    U->>D: presses → (or drags past threshold)
    D->>P: pawmatch.swipe('owner-07', 'like')
    P->>M: invoke swipe:record
    M->>M: validate input, check not already decided
    M->>M: save swipe; likesYou? → create Match
    M-->>D: {ok: true, data: {match}}
    D->>U: "It's a Pawty! 🎉" → "Nhắn tin ngay"
```

## 5. PawPal (AI assistant)

**Implemented** in `electron/assistant.cjs`:

| Item | Value |
|---|---|
| SDK | `@anthropic-ai/sdk`, created only in main |
| Model | `PAWMATCH_AI_MODEL` env var, default `claude-haiku-5-5` |
| Key | `ANTHROPIC_API_KEY` from the environment or `.env`. `isAiEnabled()` = key is present |
| Request | System prompt (role, Vietnamese, app help, activity ideas, safety tips, no diagnosis), last 20 valid messages, first message must be `user`, `max_tokens: 512` |
| Fallback | No key, or any API error → `offlineReply()` keyword rules (swipe, match, playdate, safety, dogs, cats, illness). `source: 'offline'` |
| Errors | Logged as `[assistant] Claude API error: <message>`. Never the key, never the conversation |
| Web mode | `npm run dev:web` has no Electron; `api.ts` uses a fallback that always answers offline |
| UI | `AssistantWidget`: floating button "🐾 Hỏi PawPal", 360 px panel, `aria-live="polite"` log |

**Planned (`ai-assistant`)**: `assistant:suggest`.

| `kind` | Input that main sends to Claude | Output |
|---|---|---|
| `opener` | Both owners' pet species, ages, energy and shared interests. **No names, no messages** | 3 short Vietnamese openers |
| `activity` | Both pets' species, size and energy; the city | 3 activities with a one-line reason |

The renderer sends only `matchId`; main looks up the data itself, so the page cannot inject other text.
Offline fallback: a fixed list per species from `assistant.cjs`. Tests inject a fake `client`, as
`tests/unit/assistant.test.ts` already does.

## 6. Running without Electron

`npm run dev:web` starts Vite only. `window.pawmatch` is missing, so `src/lib/api.ts` uses `webFallback`.
Each branch adds a fallback for its new methods (in-memory data is fine). The web mode is for UI work
and demos only. It does not test IPC, the data file, notifications or the real AI.

## 7. Technical decisions

| ID | Decision | Reason | Cost we accept |
|---|---|---|---|
| T1 | Electron | One TypeScript codebase for three OSes; course requires a desktop app | Large download, high memory use |
| T2 | React 19 + TypeScript strict + Vite | Five people work in parallel; types catch contract mistakes between branches | Build step; main stays CommonJS |
| T3 | Main process in CommonJS `.cjs` | Electron loads it directly with no build | Main cannot import `src/lib`; small rules are duplicated and tested twice (§4.1) |
| T4 | One JSON file for data, written atomically | No new dependency; data is small (one user, ~30 profiles) | Whole file is rewritten on each change; fine below a few MB |
| T5 | Data channels return `{ok, ...}` | Electron loses error details thrown across IPC | Every call checks `ok` |
| T6 | AI only in main, with offline fallback | Key safety; app and tests work with no key or network | Two code paths to keep in sync |
| T7 | Sample profiles with `likesYou` instead of a server | All features testable offline | Not a real social app until v2.0 |
| T8 | Placeholder page per feature with a TODO list | Each branch has a clear starting point and spec | Placeholders must be removed as features land |

## 8. Planned (v2.0): real multi-user service

Not part of this project. If continued, a backend would own profiles, swipes, matches and messages, and
the main process would call it over HTTPS (renderer still offline-only). The IPC channels in §4 stay the
same, so the UI does not change. Needed first: accounts, moderation, reporting/blocking, and a privacy
policy (see [SECURITY_AND_OS](SECURITY_AND_OS.md) §4).
