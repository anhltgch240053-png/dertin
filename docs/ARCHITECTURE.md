# Architecture

Home for: processes, IPC commands and events, the planned shelter API, technical decisions.
Related: [DATA_SCHEMA](DATA_SCHEMA.md) for tables, [SECURITY_AND_OS](SECURITY_AND_OS.md) for hardening.
Back to the [index](../CLAUDE.md).

## 1. Overview

An Electron app has several processes. Think of them as two rooms with one small window between them.

```mermaid
flowchart LR
    subgraph R[Renderer process - sandboxed, no Node.js]
        UI[app.js and art.js<br/>screens, swipe, drawing]
        PRE[preload.js<br/>window.Pawmatch]
    end
    subgraph M[Main process - full Node.js]
        IPC[ipc.js<br/>validate and answer]
        MAIN[main.js<br/>window, tray, menu]
        DB[db.js<br/>class Store]
    end
    FILE[(Pawmatch.db)]
    SEED[/pets.json/]

    UI --> PRE
    PRE -->|invoke: 9 commands| IPC
    MAIN -->|event: app:command| PRE
    IPC --> DB
    DB --> FILE
    SEED -->|read at each launch| DB
```

| Part     | May do                                                     | Must not do                                       |
| -------- | ---------------------------------------------------------- | ------------------------------------------------- |
| Renderer | Draw, listen to mouse and keyboard, call `window.Pawmatch` | Read files, run SQL, use Node.js, use the network |
| Preload  | Pass calls and events across the boundary                  | Contain logic; expose `ipcRenderer` itself        |
| Main     | Files, database, window, tray, menu                        | Trust anything that the renderer sends            |

Stack: Electron 37 or newer (with Node 22 or newer inside), plain HTML/CSS/JavaScript,
and `node:sqlite` for storage. There are zero runtime dependencies.

## 2. What happens at launch

1. Take the single-instance lock. If another copy is running, focus it and exit.
2. Open the database. If the file is damaged, keep it under a new name and start fresh. Any other
   problem (locked, disk full, newer schema) shows an error and quits, leaving the file alone.
3. Create missing tables, then insert or update the 16 pets from `src/shared/pets.json`.
4. Register the IPC handlers.
5. Create the window with the hardening options, then the menu and the tray.
6. The page loads and asks for settings, deck and family.

## 3. IPC: the reply format

The renderer always starts the call with `invoke`. Every reply has one of two shapes:

```js
{ ok: true,  data: /* result */ }
{ ok: false, error: { code: 'NOT_FOUND', message: 'A sentence the page can show' } }
```

| Code | Meaning | What the page should do |
|---|---|---|
| `BAD_INPUT` | A value is missing or wrong | Programming mistake. Log it |
| `NOT_FOUND` | No such pet, or the pet is not adopted | Reload the list |
| `ALREADY_DECIDED` | This pet already has a swipe | Reload the deck |
| `NOTHING_TO_UNDO` | There are no swipes | Show a short message |
| `FORBIDDEN_SENDER` | The call came from an unexpected page | Nothing. It should never happen |
| `DB_ERROR` | SQLite failed | Show "could not save" and keep the card on screen |

A handler never throws an exception to the renderer.

## 4. IPC: commands (renderer to main)

| Channel          | `window.Pawmatch` method | Request                                                | `data` in the reply                                                       | Error codes                                 |
| ---------------- | ------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------- | ------------------------------------------- |
| `deck:get`       | `getDeck()`              | none                                                   | `Pet[]`: undecided pets, filtered by the saved species, in position order |                                             |
| `swipe:record`   | `swipe(petId, decision)` | `{petId, decision}`; decision is `'adopt'` or `'pass'` | `{pet, decision, remaining}`                                              | `BAD_INPUT`, `NOT_FOUND`, `ALREADY_DECIDED` |
| `swipe:undo`     | `undo()`                 | none                                                   | `{pet, decision}`: the swipe that was removed                             | `NOTHING_TO_UNDO`                           |
| `family:list`    | `getFamily()`            | none                                                   | `Pet[]`, each also with `adoptedAt`, newest first                         |                                             |
| `family:return`  | `returnPet(petId)`       | `{petId}`                                              | `{pet}`                                                                   | `BAD_INPUT`, `NOT_FOUND`                    |
| `deck:reshuffle` | `reshuffle()`            | none                                                   | `{restored: n}`: how many passes were deleted                             |                                             |
| `settings:get`   | `getSettings()`          | none                                                   | `{species, closeToTray}`                                                  |                                             |
| `settings:set`   | `setSetting(key, value)` | `{key, value}`                                         | all settings, after the change                                            | `BAD_INPUT`                                 |
| `data:reset`     | `reset()`                | none                                                   | `{}`                                                                      |                                             |

Any command can also return `FORBIDDEN_SENDER` or `DB_ERROR`.
`remaining` counts the undecided pets in the deck after the swipe.

### The Pet object

| Field | Type | Notes |
|---|---|---|
| `id` | string | Never changes |
| `name`, `breed`, `bio`, `needs` | string | Use `textContent` or `esc()` |
| `species` | string | `dog`, `cat`, `rabbit`, `bird`, `hamster` or `tortoise` |
| `ageMonths` | integer | The page shows months below 24, then years |
| `sex` | string | `male` or `female` |
| `size` | string | `small`, `medium` or `large` |
| `energy` | integer | 1 (calm) to 5 (very active) |
| `traits` | string[] | Short words |
| `color` | string | Hex, for example `#f2b63d`. Fills the window |
| `art` | object | Drawing instructions for `src/renderer/art.js` |
| `adoptedAt` | string | Only in `family:list`. ISO 8601, UTC |

### Input rules

| Input | Accepted |
|---|---|
| `petId` | 1 to 40 lowercase letters, digits or hyphens (else `BAD_INPUT`), and in the `pets` table (else `NOT_FOUND`) |
| `decision` | Exactly `'adopt'` or `'pass'` |
| `key` | Exactly `'species'` or `'closeToTray'` |
| `value` for `species` | `'all'` or one of the six species |
| `value` for `closeToTray` | `true` or `false`, not the strings |

### Example: one swipe

```mermaid
sequenceDiagram
    participant U as User
    participant R as app.js
    participant P as preload.js
    participant I as ipc.js
    participant D as db.js
    U->>R: releases the card past 110 px
    R->>P: Pawmatch.swipe('pet-id', 'adopt')
    P->>I: invoke swipe:record
    I->>I: check sender, check input
    I->>D: save the swipe
    D-->>I: pet and remaining count
    I-->>R: {ok: true, data}
    R->>U: shows the celebration
```

## 5. IPC: events (main to renderer)

There is one event, `app:command`. Its payload is one string: `view:meet`, `view:family`,
`view:settings` or `undo`. The menu and tray send it.

```js
const unsubscribe = window.Pawmatch.onCommand((command) => { /* ... */ });
unsubscribe(); // stop listening
```

## 6. The browser demo

`npm run demo` puts the page into one file, `dist-demo/Pawmatch.html`. A browser has no preload, so
`src/renderer/bridge-demo.js` supplies the same `window.Pawmatch` methods and saves to localStorage.
It is for showing the interface only. It is **not** protected like the desktop app, and it does not
test IPC, SQLite, the tray or the menu. When a method changes, change both bridges.

## 7. Technical decisions

| ID | Decision | Reason | Cost we accept |
|---|---|---|---|
| T1 | Electron | One JavaScript codebase for three systems | Large download, high memory use |
| T2 | No framework, no bundler | Three screens; easy to read and explain | More manual DOM code |
| T3 | `node:sqlite` | Built in, so there is no native module to compile | Node still marks it experimental; the API may change (risk R1) |
| T4 | Replies are `{ok, ...}`, not exceptions | Electron loses details of errors thrown over IPC | Every call must check `ok` |
| T5 | Animals are SVG drawn from data | No photo licences, sharp at any size, works offline | Each new look needs drawing code |
| T6 | Pets are re-read from `pets.json` at each launch | Text fixes reach all users | Removing a pet from the file does not delete its row |
| T7 | Planned (v1.1): only the main process uses the network | The renderer keeps its strict CSP | More IPC channels |
| T8 | Planned (v1.2): `electron-updater` becomes the first runtime dependency | Electron's own updater has no Linux support | Ends the "zero dependencies" rule; needs a review |

## 8. External API: none in v1.0

Version 1.0 calls no external service. The rest of this section is **Planned (v1.1)**.

**This backend does not exist.** We define the contract here so that a partner can build it.
Base address: `https://<shelter-host>`, set at build time. HTTPS only. JSON, UTF-8.
Every request sends `Authorization: Bearer <token>`. Timeout: 10 seconds. No redirects to other hosts.

### 8.1 `GET /v1/pets` — Planned (v1.1)

| Query | Required | Meaning |
|---|---|---|
| `cursor` | no | `next_cursor` from the previous page |
| `species` | no | One of our six species |
| `updated_since` | no | ISO time. Returns only pets that changed at or after it |

```json
{
  "items": [{
    "id": "sh-1042", "name": "Mango", "species": "cat", "breed": "Mixed",
    "age_months": 14, "sex": "female", "size": "small", "energy": 3,
    "bio": "...", "traits": ["shy"], "needs": "...",
    "photo_url": "https://<shelter-host>/img/sh-1042.webp",
    "status": "available", "updated_at": "2027-01-15T09:30:00Z"
  }],
  "next_cursor": null,
  "server_time": "2027-01-15T10:00:00Z"
}
```

`status` is `available`, `reserved`, `adopted` or `removed`. Removed pets stay in the results so that
the app learns about them. The app skips pets of an unknown species and writes a line to the log.

### 8.2 `POST /v1/applications` — Planned (v1.1)

Sent only when the user presses **Send application**. A swipe alone never calls it
(decision P1 in the [PRD](PRD.md)).

Header: `Idempotency-Key: <UUID>`. The app uses the same key on every retry, and the server must
create only one application per key.

```json
{
  "pet_id": "sh-1042",
  "applicant": { "name": "...", "email": "...", "phone": null, "is_adult": true },
  "home": { "type": "flat", "other_pets": "none" },
  "message": "...",
  "consent": true
}
```

| Status | Meaning | App action |
|---|---|---|
| 201, or 200 for a repeated key | Received: `{"application_id": "...", "status": "received"}` | Mark as sent |
| 400, 422 | The form is wrong | Stop, show the problem |
| 401 | The token is wrong | Pause all sync, ask for a token |
| 404, 409 | The pet is not available any more | Stop, tell the user kindly |
| 429 | Too many requests | Wait for `Retry-After`, then retry |
| 5xx, or no connection | Temporary problem | Retry |

Error body: `{"error": {"code": "PET_NOT_AVAILABLE", "message": "..."}}`.
Retry times are in [DATA_SCHEMA](DATA_SCHEMA.md) section 8.
The shelter replies to the applicant by email. v1.1 has no status tracking inside the app.

### 8.3 Planned IPC additions (v1.1)

| Channel | Purpose |
|---|---|
| `application:send` | Save an application to the outbox |
| `application:list` | Show applications and their state |
| `sync:status` | Last sync time, waiting items, last error |
| `token:set`, `token:clear` | Save or delete the token. The token is never sent back to the renderer |
