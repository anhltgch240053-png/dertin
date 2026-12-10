# Roadmap

Home for: milestones, branch dependencies, risks, test checklist, packaging.
Related: [PRD](PRD.md) for scope, [TEAM](TEAM.md) for owners, [SECURITY_AND_OS](SECURITY_AND_OS.md) for OS details.
Back to the [index](../CLAUDE.md).

## 1. The five branches

Work is split into five feature branches plus `main` ([TEAM](TEAM.md)). Each merges to `main` by PR,
with `npm run test:all` green and one review.

| Branch | Delivers (PRD) | Depends on | Others depend on it for |
|---|---|---|---|
| `feature/onboarding-profile` | F1, F2 – profile, pets, photos, **data store**, sample profiles, reset | – | The store (`store.cjs`), `profile:get`, seed file |
| `feature/discover-swipe` | F3, F4, F5 – deck, swipe, score, match modal, filters, undo | store, seed | `Match` records, `isMutualLike` |
| `feature/matches-chat` | F6, F7 – match grid, unmatch, chat, canned replies | store, matches | `Message` records; chat screen for the opener button |
| `feature/playdates` | F8, F9 – create/list/cancel, reminders | store, matches | Playdate form for the activity button |
| `feature/ai-assistant` | F10, F11 – PawPal widget, `assistant:suggest`, offline lists | matches (for suggestion input) | Opener and activity buttons |

**How to avoid waiting on each other:** in week 1 the team agrees the IPC contract in
[ARCHITECTURE](ARCHITECTURE.md) §4 and the types in [DATA_SCHEMA](DATA_SCHEMA.md) §2. The
`onboarding-profile` branch merges a **thin store first** (read/write the file, empty collections) before
its UI. Until then, every branch builds against the `webFallback` in `src/lib/api.ts` with in-memory data,
so UI work can start on day one.

```mermaid
flowchart LR
    M0[M0 Skeleton ✓] --> M1[M1 Contract + thin store]
    M1 --> P[onboarding-profile UI]
    M1 --> D[discover-swipe]
    D --> C[matches-chat]
    D --> PD[playdates]
    M1 --> AI1[ai-assistant: widget polish]
    C --> AI2[ai-assistant: opener]
    PD --> AI3[ai-assistant: activities]
    P & C & PD & AI2 & AI3 --> M4[M4 Integration + tests]
    M4 --> M5[M5 Release v1.0]
```

## 2. Milestones

Durations are **estimates** for a five-person student team working part-time. They are not promises.

| Phase | Goal | Estimate | Finished when |
|---|---|---|---|
| M0 | Skeleton: Electron + React shell, sidebar, placeholder pages, PawPal widget with Claude + offline, design tokens, CI | **Done** (on `main`) | `npm run test:all` green |
| M1 | IPC contract agreed; types added to `types.ts`; thin `store.cjs` with atomic writes; seed file with ≥ 24 sample profiles | 1 week | `profile:get/save` work end to end; contract PR merged |
| M2 | Feature work in parallel: profile UI, deck + swipe + match, PawPal polish | 2–3 weeks | Each branch's "Done when" in PRD §3 passes for its M stories |
| M3 | Matches + chat, playdates + reminders, PawPal suggestions | 2–3 weeks (overlaps M2) | All **M** stories pass; **S** stories started |
| M4 | Integration: placeholders removed, full journey works, accessibility pass, user tests with 5 people | 1–2 weeks | Checklists A–G in §4 pass; PRD §8 targets met |
| M5 | Release v1.0: packaged builds for Windows (+ macOS/Linux if a team member has the OS) | 1 week | §5 done; go/no-go in §8 is "go" |

## 3. Risks

| ID | Risk | Warning sign | What we do | Owner |
|---|---|---|---|---|
| R1 | Branches block on the store | Nobody can save data in week 3 | Thin store merged in M1; `webFallback` for UI work | `onboarding-profile` |
| R2 | Merge conflicts in shared files (`main.cjs`, `preload.cjs`, `api.ts`, `types.ts`) | Long conflict fixes | Merge `main` into your branch often; add channels in one block per branch; small PRs | everyone |
| R3 | Users think sample profiles are real people | Test user asks "is Minh real?" | "Hồ sơ mẫu" chip on cards and chat; PawPal mentions it | `discover-swipe` |
| R4 | API key committed or shared in chat | `.env` appears in `git status` | `.gitignore`; review checklist; revoke at once ([SECURITY_AND_OS](SECURITY_AND_OS.md) §3) | everyone |
| R5 | No API key during demo | PawPal answers only keyword replies | Offline mode is designed for this; test the demo in offline mode too | `ai-assistant` |
| R6 | AI suggestions are slow or poor | > 5 s wait; odd text | `claude-haiku-5-5`, `max_tokens` small, 10 s timeout then offline list | `ai-assistant` |
| R7 | Reminders do not show on Windows | Test shows no toast | Set `appUserModelId`; test on the packaged app, not only `npm run dev` | `playdates` |
| R8 | Arrow keys swipe while typing in a filter or chat | Cards disappear while typing | Ignore keys when focus is in a text field; checklist B item 4 | `discover-swipe` |
| R9 | One team member leaves | A branch stalls | Each PR is reviewed by someone from another branch, so two people know every area | lead |
| R10 | Placeholders left in the release | A page still shows "TODO" | Checklist G | lead |

## 4. Test checklist for v1.0

Automated tests run on every PR via CI (`.github/workflows/ci.yml`: typecheck, lint, unit, build, e2e).
The manual list is done on the **packaged app** with a fresh data folder.

**A. Automated**

- [ ] `npm run test:all` passes locally and in CI
- [ ] Unit tests for every function in `src/lib` (matching, mutual like, chat rules, playdate date rules)
- [ ] Unit tests for `store.cjs` validation and the damaged-file path
- [ ] `assistant.test.ts` covers offline, Claude via injected client, API error, and `assistant:suggest`
- [ ] At least one render/interaction test per feature folder
- [ ] E2E: first start → profile → like until match → send message → create playdate → ask PawPal

**B. Profile and Discover**

- [ ] 1. First start opens onboarding; other screens show "Tạo hồ sơ trước nhé"
- [ ] 2. Profile with 2 pets survives a restart; editing re-sorts the deck
- [ ] 3. Like/Pass by drag, button and → / ←; short slow drag springs back
- [ ] 4. Typing in a filter or chat field never swipes
- [ ] 5. Double-press → creates one swipe only
- [ ] 6. A like on a `likesYou` profile shows "It's a Pawty! 🎉"; Esc closes; focus returns
- [ ] 7. Undo restores the last card and removes a fresh match; not offered once a chat exists
- [ ] 8. Filters work and survive a restart; empty states appear with the right buttons

**C. Matches and Chat**

- [ ] Matches newest first; score shown
- [ ] Message saved and shown after restart; empty message cannot be sent; 1 000 char limit
- [ ] Sample profile replies once per message, labelled "Hồ sơ mẫu"
- [ ] Unmatch: confirmation mentions playdates; chat gone; upcoming playdates cancelled

**D. Playdates**

- [ ] Create from Playdates, Matches and Chat (preselected match)
- [ ] Past time refused; upcoming/past/cancelled lists correct
- [ ] Reminder 1 hour before appears as OS notification on each tested OS; clicking it opens Playdates

**E. PawPal**

- [ ] With key: answers in Vietnamese; refuses to diagnose and refers to a vet
- [ ] Without key or network: keyword answers, no error shown
- [ ] Opener and activity suggestions fill the input, never send by themselves
- [ ] Nothing in §8 of [DATA_SCHEMA](DATA_SCHEMA.md) is violated (check the request body in a debug log)

**F. Security and data**

- [ ] Force-quit right after a swipe, a message and a playdate: all saved
- [ ] Fill `pawmatch-data.json` with garbage: app starts, keeps `*.corrupt-*.json`, opens onboarding
- [ ] `.env` is not inside the packaged app (`npx asar list` on `app.asar`)
- [ ] DevTools does not open in the packaged app
- [ ] Review checklist in [SECURITY_AND_OS](SECURITY_AND_OS.md) §7 done for every merged PR

**G. Accessibility, layout and polish**

- [ ] Whole journey with keyboard only; focus always visible
- [ ] Icon buttons have `aria-label`; logs use `aria-live`
- [ ] Reduced motion: no rotation or fly-out
- [ ] 960 × 640 and full screen look right; Windows scaling 125 % / 150 %
- [ ] No placeholder or "TODO" text on any screen; all text in Vietnamese
- [ ] Only tokens from `src/styles/tokens.css` (no hard-coded colours or pixel values)

## 5. Packaging

1. Set the version in `package.json`.
2. `npm ci`, then `npm run test:all`, then `npm run dist` **on each OS** you release for
   (NSIS on Windows, DMG on macOS, AppImage on Linux; see `build` in `package.json`).
3. Results are in `release/`. Install on a computer **without** Node.js and repeat checklists B–F briefly.
4. Make checksums and publish them beside the files:
   Windows `Get-FileHash <file>`; macOS `shasum -a 256 <file>`; Linux `sha256sum <file>`.
5. Tag the commit on `main`: `git tag v1.0.0`.

## 6. v1.0 is unsigned: what testers see

Only install a file from the team, after comparing its checksum.

| System | What appears | What the tester does |
|---|---|---|
| Windows | "Windows protected your PC" | **More info** → **Run anyway** |
| macOS | "Apple could not verify…" | System Settings → Privacy & Security → **Open Anyway** |
| macOS, "app is damaged" | Same block, other words | `xattr -dr com.apple.quarantine /Applications/PawMatch.app` |
| Linux AppImage | Nothing | `chmod +x` the file, then run it |

## 7. Signing (optional, after v1.0)

Signing costs money and takes time; it is not needed for the course. If done later:

- **Windows:** an OV certificate on a hardware token or a cloud signing service; configure
  `build.win` in `package.json`. SmartScreen may still warn until the app has reputation.
- **macOS:** Apple Developer Program, a Developer ID Application certificate, and notarization
  (`notarize: true` in `build.mac`).
- **Linux:** publish `SHA256SUMS` with a GPG signature.

Never commit certificates or signing passwords; keep them in CI secrets.

## 8. Release decision

| Go | No-go |
|---|---|
| Checklists A–F pass; G has no blocking problem | Any lost profile, match, message or playdate |
| All **M** stories in PRD §3 done | API key in the repo or in the packaged app |
| Known problems are written in the release notes | Any screen that suggests sample profiles are real people |
| PRD §8 targets met with 5 test users | A placeholder page in the release |
