# Security and operating systems

Home for: Electron hardening, the Anthropic API key, privacy, safety for in-person playdates, and
differences between Windows, macOS and Linux.
Related: [ARCHITECTURE](ARCHITECTURE.md) for IPC, [DATA_SCHEMA](DATA_SCHEMA.md) for stored data,
[ROADMAP](ROADMAP.md) for packaging.
Back to the [index](../CLAUDE.md).

Status labels: **Implemented** = on `main` today; **To do** = required before v1.0 release, owner in brackets.

## 1. What we protect

PawMatch v1.0 stores a personal profile (name, city, pets, photos), chat messages and meeting plans on the
user's computer, and it holds an **API key that costs money**. The main technical danger is Electron
itself: a page with too much power can damage the whole computer.

| Threat | Likely? | Protection |
|---|---|---|
| Hostile script in the page | Low: we load only our own bundle | CSP, sandbox, no Node.js in the page, React escaping, no `dangerouslySetInnerHTML` |
| The API key leaks | **Medium** if someone commits `.env` or logs it | Key only in main, `.env` ignored by git, never logged (§3) |
| Bad data over IPC (bugs or injected script) | Low | Validation in main for every channel ([DATA_SCHEMA](DATA_SCHEMA.md) §4) |
| Prompt injection via text sent to PawPal | Low impact: PawPal has no tools and cannot act | PawPal only returns text; suggestions only fill an input (PRD P6) |
| Personal data sent to a third party | Medium | Only PawPal questions and pet facts go to Anthropic ([DATA_SCHEMA](DATA_SCHEMA.md) §8) |
| A modified copy of the app is shared | **Medium: v1.0 is unsigned** | Publish checksums ([ROADMAP](ROADMAP.md) §6) |
| Another program reads the data file | Possible | Accepted in v1.0: file is in the user's own profile folder, not encrypted |
| Physical risk at a playdate | Real in v2.0; none with sample profiles | Safety tips in the form and in PawPal (§5) |

## 2. Electron hardening

### 2.1 Window options (`electron/main.cjs`) — Implemented

| Option | Value | Effect |
|---|---|---|
| `contextIsolation` | `true` | The page cannot reach or change preload code |
| `nodeIntegration` | `false` | No `require`, files or processes in the page |
| `sandbox` | `true` | The OS limits the page process |
| `preload` | `electron/preload.cjs` | Exposes only `window.pawmatch` via `contextBridge` |

These three values are CLAUDE.md rule 1. Changing them needs a written reason in
[ARCHITECTURE](ARCHITECTURE.md) §7 and team approval.

### 2.2 Content Security Policy (`index.html`) — Implemented

```text
default-src 'self';
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
font-src 'self' https://fonts.gstatic.com;
img-src 'self' data:;
```

| Consequence | Do this |
|---|---|
| Inline `<script>` does not run | All code goes through Vite modules |
| `fetch()` to the internet fails | Correct. Network calls belong in main |
| Pet photos | Shown as `data:` URLs from `photo:get`, never `file://` paths |
| Google Font (Be Vietnam Pro) | Allowed. **To do (`main`):** bundle the font locally and remove both Google hosts, so the app makes no network call by itself |

`'unsafe-inline'` for styles is there because Vite injects CSS as `<style>` tags in development.
**To do (`main`):** check whether the production build still needs it, and remove it if not. If the CSP blocks something, change your
code, not the CSP.

### 2.3 Other rules

| What | Rule | Status |
|---|---|---|
| IPC handlers | Use `ipcMain.handle`; validate every field; return `{ok:false, error}` instead of throwing | Implemented for `assistant:ask` (filters roles, types, last 20). To do for each new channel |
| IPC sender | Reject calls whose `event.senderFrame.url` is not our page | To do (`main`) |
| Preload | Expose functions only, never `ipcRenderer` or Node objects | Implemented |
| `window.open`, new windows | `setWindowOpenHandler(() => ({action: 'deny'}))` | To do (`main`) |
| Navigation away | Block `will-navigate` except the dev server/`dist` | To do (`main`) |
| Permission requests (camera, location…) | `session.setPermissionRequestHandler` → deny all | To do (`main`) |
| File access | Only main reads files; `photo:pick` uses the OS dialog, `photo:get` reads only inside `userData/photos/` | To do (`onboarding-profile`) |
| DevTools | Only in development | To do (`main`) |

### 2.4 About `--no-sandbox` in tests

`tests/e2e/app.spec.ts` starts Electron with `--no-sandbox` on Linux and in CI, because GitHub's runners
cannot create Chromium's sandbox. This is **only for the test runner**. Never ship it and never tell users
to run with it.

## 3. Secrets: the Anthropic API key

| Rule | Status |
|---|---|
| The key is read only in main: `process.env.ANTHROPIC_API_KEY`, optionally loaded from `.env` by `main.cjs` | Implemented |
| `.env` and `.env.*` are in `.gitignore`; `.env.example` has empty values | Implemented |
| The renderer can only ask `getAppInfo().aiEnabled` (a boolean), never the key | Implemented |
| Errors log `err.message` only, never the key, headers or conversation | Implemented |
| The key never appears in IPC replies, screenshots, PR text or issues | Team rule |
| MCP tokens (`GITHUB_PERSONAL_ACCESS_TOKEN`, `STITCH_API_KEY`) live in environment variables, not in `.mcp.json` | Implemented (`.mcp.json` uses `${…}`) |

**Packaged app:** `.env` is not packed (`build.files` lists only `dist/`, `electron/`, `package.json`).
An installed PawMatch therefore runs PawPal **offline** unless the user sets `ANTHROPIC_API_KEY` in their
own environment. That is the intended v1.0 behaviour: we never ship our key inside the app, because anyone
can unpack an Electron app and read it.

If a key leaks: revoke it in the Anthropic Console at once, create a new one, and check usage.

**Planned (v2.0):** a backend holds the key and the app talks to the backend, so users never need one.

## 4. Privacy

| Question | v1.0 |
|---|---|
| Account or login | None |
| Personal data stored | Own profile, pet photos, messages, playdates — local file only |
| Data sent out | PawPal questions; for suggestions, pet facts and city ([DATA_SCHEMA](DATA_SCHEMA.md) §8). Font download (until bundled) |
| Telemetry, analytics | None |
| OS permissions | Notifications (for reminders). No camera, location or microphone |
| Delete data | Profile → **Xoá toàn bộ dữ liệu**; uninstalling does **not** delete `userData` |

PawPal tells the user, in the panel's greeting or a small note, that questions are processed by an AI
service. **To do (`ai-assistant`).** Users should not type personal details into PawPal.

Before any v2.0 with real users: privacy notice, consent, age check (18+), reporting and blocking, and a
moderation plan.

## 5. Safety for playdates

Even with sample profiles, the product teaches habits for meeting strangers:

- The playdate form shows "Nên chọn nơi công cộng nhé" under **Địa điểm**.
- PawPal's system prompt includes safety tips (public place, tell someone, check vaccination records) —
  Implemented in `assistant.cjs`.
- No exact addresses or live location are ever shared by the app.
- PawPal must not diagnose pet illnesses; it refers to a vet — Implemented in the system prompt and
  offline rules.

## 6. Differences between systems

### 6.1 Behaviour

| Topic | Windows | macOS | Linux |
|---|---|---|---|
| Installer (`npm run dist`) | NSIS `.exe` | `.dmg` | `.AppImage` |
| Closing the last window | Quits | App stays in the Dock (Electron default) | Quits |
| Shortcut modifier | Ctrl | Cmd | Ctrl |
| Notifications | Action Center; needs the app's `appUserModelId` set (`app.setAppUserModelId('com.pawmatch.desktop')`) or they may not show | Asks the user for permission the first time | Needs a notification daemon (most desktops have one) |
| Data folder | See [DATA_SCHEMA](DATA_SCHEMA.md) §1 | same | same; folder name is case-sensitive |
| Unsigned build warning | SmartScreen "Windows protected your PC" | Gatekeeper blocks; "Open Anyway" in Privacy & Security | None |

### 6.2 Windows notes

- Test with display scaling at 125 % and 150 %; the 960 × 640 minimum is in scaled pixels.
- Antivirus may flag unsigned Electron apps. Signing is the real fix ([ROADMAP](ROADMAP.md) §7).
- Vietnamese text: the Be Vietnam Pro font covers all diacritics; the fallback Segoe UI does too.

### 6.3 macOS notes

- Apple Silicon (arm64) and Intel (x64) need separate builds, or a universal build.
- Unsigned builds downloaded from the internet may show "app is damaged":
  `xattr -dr com.apple.quarantine /Applications/PawMatch.app` (testers only).

### 6.4 Linux notes

- **Sandbox:** Ubuntu 23.10+ restricts the kernel feature Chromium's sandbox needs. An AppImage may stop
  with a "SUID sandbox helper" error. Fix with an AppArmor profile or a `.deb` build — **not** `--no-sandbox`.
- **AppImage** needs FUSE 2 (`libfuse2t64` on Ubuntu 24.04).
- Test on both Wayland and X11.

## 7. Security checklist for code review

- [ ] `contextIsolation`, `sandbox`, `nodeIntegration` unchanged
- [ ] New IPC channel added in `main.cjs`, `preload.cjs` and `api.ts`, with input validation in main
- [ ] No `ipcRenderer`, `require` or Node object exposed to the page
- [ ] No `dangerouslySetInnerHTML`; user and AI text rendered as text
- [ ] No API key, token or `.env` in the diff; no key or conversation in logs
- [ ] Data sent to Anthropic matches [DATA_SCHEMA](DATA_SCHEMA.md) §8 (no names, no owner chats)
- [ ] No CSP change, or a written reason
- [ ] No new dependency without a reason in the PR (CLAUDE.md rule 7)
- [ ] Electron is a supported version (only the latest three majors get security fixes)
