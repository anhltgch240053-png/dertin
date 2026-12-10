# Security and operating systems

Home for: sandboxing, secrets, permissions, and differences between macOS, Windows and Linux.
Related: [ARCHITECTURE](ARCHITECTURE.md) for IPC, [ROADMAP](ROADMAP.md) for signing steps.
Back to the [index](../CLAUDE.md).

## 1. What we protect

v1.0 is a low-risk app: no network, no accounts, no secrets, and no personal data except which fictional
pets the user liked. The main danger is the technology. An Electron page with too much power can damage
the whole computer. So we give the page almost no power.


| Threat                                             | Likely in v1.0?                      | Protection                                                                |
| -------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------- |
| Hostile script runs in the page                    | Very low: we load only our own files | CSP, sandbox, no Node.js in the page                                      |
| The page is sent to another website                | Very low                             | Navigation and new windows are blocked                                    |
| Bad data arrives over IPC                          | Low: only bugs                       | Validation in `src/main/ipc.js`                                           |
| SQL injection                                      | Low                                  | Parameters in every statement                                             |
| A changed copy of the app is shared                | **Medium: v1.0 is not signed**       | Publish checksums; sign later                                             |
| Another program on the computer reads the database | Possible                             | Accepted in v1.0: the data is not sensitive and the file is not encrypted |


## 2. Hardening

### 2.1 Window options (`src/main/main.js`)


| Option             | Value            | Effect                                        |
| ------------------ | ---------------- | --------------------------------------------- |
| `sandbox`          | `true`           | The OS limits what the page process can do    |
| `contextIsolation` | `true`           | The page cannot change preload code           |
| `nodeIntegration`  | `false`          | The page has no `require`, files or processes |
| `spellcheck`       | `false`          | Chromium does not download dictionaries       |
| DevTools           | development only | Not available in packaged apps                |


### 2.2 Content Security Policy (`src/renderer/index.html`)

```text
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:
```


| Consequence for developers                       | Do this                                               |
| ------------------------------------------------ | ----------------------------------------------------- |
| Inline `<script>` and `onclick="..."` do not run | Put code in a `.js` file, use `addEventListener`      |
| `style="..."` in HTML has no effect              | Use a class, or `element.style.x = ...` in JavaScript |
| `fetch()` fails                                  | Correct. The page must not use the network            |
| Web fonts do not load                            | Use system fonts                                      |


If the CSP blocks something, change your code, not the CSP.

### 2.3 Other blocks


| What                                                             | Rule                            |
| ---------------------------------------------------------------- | ------------------------------- |
| Permission requests (camera, location, notifications and others) | All denied                      |
| `window.open`                                                    | Denied                          |
| Navigation to another page                                       | Blocked                         |
| `<webview>`                                                      | Blocked                         |
| IPC from an unknown sender                                       | `FORBIDDEN_SENDER`              |
| Second copy of the app                                           | Exits; the first one gets focus |


### 2.4 Planned hardening


| Item                                                                       | Version        | Why                                                                                                           |
| -------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------- |
| Electron fuses: turn off `runAsNode` and Node options, load only from asar | Planned (v1.1) | Stops others from using our signed app to run their code                                                      |
| Custom `Pawmatch-img:` protocol for cached photos, added to `img-src`      | Planned (v1.1) | The page still cannot load images from the internet                                                           |
| Limits for text from the shelter (length, no HTML)                         | Planned (v1.1) | Shelter text is not trusted. `art.js` must then escape `pet.name` too; today it only sees our own `pets.json` |


## 3. Secrets

### 3.1 v1.0: none

There are no passwords, keys or tokens in the app or in this repository. Signing certificates must never be
committed. Keep them outside the project folder or in your CI's secret store.

### 3.2 Planned (v1.1): the shelter API token

v1.1 has no user accounts. The shelter gives each pilot tester a token, and the tester pastes it into
Settings. We store it with Electron's `safeStorage`, which uses the password store of the OS.


| System  | `safeStorage` uses                   | Protects against                                     |
| ------- | ------------------------------------ | ---------------------------------------------------- |
| macOS   | Keychain                             | Other users and, normally, other apps                |
| Windows | DPAPI                                | Other users. **Not** other programs of the same user |
| Linux   | libsecret (GNOME Keyring) or KWallet | Other users                                          |


Rules:

1. Call `safeStorage` only after the app's `ready` event.
2. On Linux, call `safeStorage.getSelectedStorageBackend()`. If it returns `basic_text`, the "encryption"
 uses a fixed password and protects nothing. **Do not save the token.** Keep it in memory, and tell the
 user that they must enter it again next time.
3. If `isEncryptionAvailable()` is false, do the same on every system.
4. Save only the encrypted bytes, in `<userData>/token.bin`. Never in `settings`.
5. The renderer can set or delete the token, but can never read it.
6. Never write the token to a log or an error message.
7. If decryption fails (for example, after moving to a new computer), delete the file and ask again.

**Dependency:** sign the macOS app before this ships. With unsigned builds, macOS sees each new version as a
different app and may ask for Keychain access every time.

```js
// Planned (v1.1). Not in the code.
function canPersistToken() {
  if (!safeStorage.isEncryptionAvailable()) return false;
  if (process.platform !== 'linux') return true;
  return !['basic_text', 'unknown'].includes(safeStorage.getSelectedStorageBackend());
}
```

## 4. Permissions and privacy


| Question                    | v1.0                           | Planned (v1.1)                                  |
| --------------------------- | ------------------------------ | ----------------------------------------------- |
| OS permissions              | None                           | None                                            |
| Administrator rights to run | No                             | No                                              |
| Network                     | None                           | HTTPS to one shelter host                       |
| Personal data               | Only local swipes and settings | Name and email in an application                |
| Telemetry                   | None                           | None                                            |
| Delete data                 | Settings, Start over           | Also deletes applications, images and the token |


Before v1.1 collects personal data it needs: a short privacy notice, a consent box that is not already
checked, an "I am 18 or older" check, and the shelter's agreement on how it stores the data.

Check the "no network" promise; do not just believe it. The test is in ROADMAP checklist E.

## 5. Differences between systems

### 5.1 Behaviour


| Topic                     | macOS                                        | Windows                                                      | Linux                                                   |
| ------------------------- | -------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------- |
| Menu position             | Top of the screen; first menu is Pawmatch    | In the window; first menu is File                            | In the window; first menu is File                       |
| Shortcut key              | Cmd                                          | Ctrl                                                         | Ctrl                                                    |
| Tray name                 | Menu bar                                     | Notification area; Windows may hide the icon under the arrow | Depends on the desktop                                  |
| Tray click                | Opens the menu                               | Left click opens the window                                  | Left click opens the window, if the desktop supports it |
| Close, `closeToTray` on   | Hides                                        | Hides                                                        | Hides, if there is a tray                               |
| Close, `closeToTray` off  | Quits (unusual for macOS, chosen on purpose) | Quits                                                        | Quits                                                   |
| Data folder               | See [DATA\_SCHEMA](DATA_SCHEMA.md) section 1 | same                                                         | same, and the folder name is case-sensitive             |
| Uninstalling deletes data | No                                           | No                                                           | No                                                      |


### 5.2 macOS notes

- Each Mac has an Apple Silicon (arm64) or Intel (x64) processor. Build and test for both, or write on the
download page which one it is for.
- An unsigned download is blocked by Gatekeeper. See ROADMAP section 6.
- The tray image should be a small black "template" image so that it is visible in light and dark mode.
v1.0 uses one coloured icon (dark paw on an amber disc) on every system.

### 5.3 Windows notes

- An unsigned installer shows the SmartScreen warning "Windows protected your PC".
- Antivirus programs sometimes block unsigned Electron apps. Signing is the real fix.
- Test with display scaling at 125% and 150%. The 820 px layout limit is in scaled pixels.

### 5.4 Linux notes

- **Tray:** standard GNOME has no tray without the AppIndicator extension (Ubuntu includes it). If the tray
cannot be created, closing the window quits. But on some desktops creation *succeeds* and no icon is
visible. The user can then get the window back by starting Pawmatch again.
- **Sandbox:** recent Ubuntu versions (23.10 and later) restrict the kernel feature that Chromium's sandbox
needs. An AppImage may stop with a "SUID sandbox helper" error. Use the `.deb` there.
**Do not** tell users to run with `--no-sandbox`; it turns off our most important protection.
- **AppImage:** needs FUSE 2. On Ubuntu 24.04 install `libfuse2t64`.
- **Wayland and X11:** test on both. Focusing the window from the tray can behave differently.

## 6. Security checklist for code review

- [ ] No change to the options in section 2, or a written reason in ARCHITECTURE section 7
- [ ] New IPC handlers check the sender and every input field
- [ ] No `innerHTML` with pet data that has not been through `esc()`
- [ ] No SQL built by joining strings
- [ ] `ipcRenderer` is not exposed in the preload
- [ ] No secret, certificate or token in the commit
- [ ] No new dependency, or a recorded decision
- [ ] Electron is a supported version (Electron supports only the latest three major versions)