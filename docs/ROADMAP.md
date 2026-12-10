# Roadmap

Home for: milestones, risks, test checklist, packaging and signing.
Related: [PRD](PRD.md) for scope, [SECURITY_AND_OS](SECURITY_AND_OS.md) for OS details.
Back to the [index](../CLAUDE.md).

## 1. Milestones

Durations are **estimates** for two students working part-time. They are not promises.

| Phase | Version | Goal | Estimate | Finished when |
|---|---|---|---|---|
| 1 | v1.0 | Offline app with 16 fictional pets | code complete, then 1 week of testing | Checklists A to H pass on every OS that you release for |
| 2 | v1.0.1 | Signed builds; fixes from user tests | 1 to 2 weeks, plus waiting for certificates | Installs without a warning on macOS |
| 3 | v1.1 | Planned: live shelter catalogue | 5 to 7 weeks after a shelter partner exists | Section 2 is complete |
| 4 | v1.2 | Planned: automatic updates | 1 to 2 weeks | v1.2.0 updates itself to v1.2.1 on all systems |

**The order matters.** Signing comes before v1.1 (Keychain) and before v1.2 (macOS refuses unsigned
updates). **v1.1 does not start without a shelter partner.** There is no backend; building one is a
separate project.

## 2. Planned (v1.1) work breakdown

| Step | Work | Owner role | Finished when |
|---|---|---|---|
| 1 | Find a partner; agree on the API in [ARCHITECTURE](ARCHITECTURE.md) section 8 | Project manager | Written agreement |
| 2 | Make a fake shelter server for tests | Data developer | Tests run without the internet |
| 3 | Schema version 2 and migration | Data developer | A v1.0 database opens with no lost swipes |
| 4 | Catalogue sync and image cache | Data developer | Works after the connection is cut in the middle |
| 5 | Application form; right swipe means "interested" | UI developer | No request is sent by a swipe alone |
| 6 | Outbox with retry | Data developer | 10 crashes while sending cause 0 double applications |
| 7 | Token storage | Platform developer | All rules in [SECURITY_AND_OS](SECURITY_AND_OS.md) section 3.2 are tested |
| 8 | Privacy notice and consent | Project manager | The partner has approved the text |

## 3. Risks

| ID | Risk | Warning sign | What we do | Owner role |
|---|---|---|---|---|
| R1 | `node:sqlite` is experimental and changes | Tests fail after an Electron update | All SQL is in `db.js`, so one file changes. Commit the lock file. Run the app, not only the tests, after each update | Data developer |
| R2 | Tests use your own Node; the app uses the Node inside Electron. Tests can pass while the app fails | Works in `npm test`, fails in `npm start` | Checklist A starts the real app | Data developer |
| R3 | Users think closing means quitting | Test users ask "is it still running?" | Show a one-time message, or change the default to off | UI developer |
| R4 | The tray icon is missing from the packaged app: electron-builder does not pack `build/` automatically | Tray works in `npm start` only | `build/tray.png` is listed in `package.json` `build.files`. Confirm with checklist H | Platform developer |
| R5 | A user thinks the adoption is real | A test user asks when the pet arrives | The Settings screen says so. If test users miss it, also say it on the celebration | Project manager |
| R6 | Certificates take weeks, or are not sold in your country | No certificate one week before release | Start early; use the unsigned route in section 6 | Project manager |
| R7 | No shelter joins | No agreement after 6 weeks | Stop at v1.0.1. It is a complete project | Project manager |
| R8 | One Ctrl/Cmd+Z undoes two swipes, because both menu and page react | Two pets return | Checklist B, item 6 | UI developer |

## 4. Test checklist for v1.0

Do it on the **packaged app**, not only with `npm start`. Use a new user account or delete the data folder first.

**A. Automatic**


- [ ] `npm test` passes with Node 22.13 or newer
- [ ] `npm start` opens the window with no error in the terminal

**B. Meet**


- [ ] 1. Drag 100 px slowly: the card springs back. Drag 120 px: it commits
- [ ] 2. A short, fast flick commits
- [ ] 3. Adopt works by drag, button and Right arrow; pass by drag, button and Left arrow
- [ ] 4. Celebration open: arrow keys do nothing; Enter continues; Esc closes
- [ ] 5. Undo 16 times after 16 swipes: all pets are back. Undo once more: no crash
- [ ] 6. Press Ctrl/Cmd+Z **once**: exactly one swipe is undone
- [ ] 7. Hold Left arrow for 3 seconds: no error, and Undo brings the pets back
- [ ] 8. Click a species filter, then press an arrow key: one clear result, not a swipe and a filter change
- [ ] 9. Choose a species, restart: the filter is still active
- [ ] 10. Finish the deck; "Meet passed pets again" brings back passed pets only
- [ ] 11. Adopt all 16: the finished screen does not trap the user
- [ ] 12. Adopt a dog, change the filter to cats, press Undo: the dog is no longer in My family

**C. My family and Settings**


- [ ] Newest pet is first; the count in the navigation is correct
- [ ] Return: cancel changes nothing; confirm returns the pet to the deck
- [ ] Reset: cancel changes nothing; confirm empties the family and restores default settings

**D. Window, tray, menu**


- [ ] Close with `closeToTray` on: hides; the tray brings it back
- [ ] macOS: while hidden, click the Dock icon: the window returns
- [ ] Close with `closeToTray` off: quits, and no process remains
- [ ] Tray Quit and menu Quit really quit, with `closeToTray` on
- [ ] Second launch focuses the first window, also when it is hidden
- [ ] Linux without a tray: close quits
- [ ] All menu items and shortcuts work

**E. Data and security**



- [ ] Force-quit right after a swipe, restart: the swipe is saved
- [ ] Quit, fill `Pawmatch.db` with text, start: the app works and a `Pawmatch.corrupt-*.db` exists; no old `-wal` file is left beside the new database
- [ ] Disconnect from the internet: everything works
- [ ] Watch the traffic for 5 minutes (Little Snitch, Resource Monitor, or `ss -tp`): Pawmatch makes no connection
- [ ] Packaged app: DevTools does not open with any shortcut

**F. Accessibility and layout**


- [ ] 4.5:1 contrast on all 16 colours, also in the middle of a drag
- [ ] Reduced motion: no rotation, no fly-out
- [ ] 400 x 640, 819 px, 820 px and full screen all look right
- [ ] A complete session with the keyboard only

**G. Browser demo**



- [ ] `npm run demo`, then open `dist-demo/Pawmatch.html` from disk: swipe, undo, reload; decisions are kept

**H. Packaged app**


- [ ] Installs on a computer **without** Node.js
- [ ] App icon and tray icon are visible
- [ ] 16 pets appear on the first start
- [ ] Installing over an old version keeps the data

## 5. Packaging

1. Set the version in `package.json`.
2. Before the first release, replace the placeholder `author` and `homepage` in `package.json`. Then run `npm ci`, then `npm test`, then `npm run dist` **on each OS**.
3. The results are in `release/`. Do checklist H.
4. Make checksums and publish them beside the files:
   macOS `shasum -a 256 <file>`; Linux `sha256sum <file>`; Windows `Get-FileHash <file>`.
5. Tag the commit: `git tag v1.0.0`.

## 6. v1.0 is unsigned: what testers see

Only install a file from the team, after comparing its checksum.

| System                  | What appears                   | What the tester does                                                         |
| ----------------------- | ------------------------------ | ---------------------------------------------------------------------------- |
| macOS                   | "Apple could not verify..."    | Click Done. System Settings &gt; Privacy &amp; Security &gt; **Open Anyway** |
| macOS, "app is damaged" | The same block, in other words | `xattr -dr com.apple.quarantine /Applications/Pawmatch.app`                  |
| Windows                 | "Windows protected your PC"    | **More info** &gt; **Run anyway**                                            |
| Linux AppImage          | Nothing                        | `chmod +x` the file, then run it                                             |
| Linux deb               | Nothing, or a notice           | `sudo apt install ./<file>.deb`                                              |

## 7. Signing: Planned (v1.0.1)

Prices and rules change. Check them with the provider before you pay.

### 7.1 macOS

1. Join the Apple Developer Program (a yearly fee). A team account needs a legal organisation.
2. Create a **Developer ID Application** certificate and install it in your login keychain. Check:
   `security find-identity -v -p codesigning`
3. In App Store Connect create an API key for notarization. Save the `.p8` file outside the project.
4. In `package.json` `build.mac`, `hardenedRuntime` is already `true`. Add `notarize: true`.
   Electron needs the entitlement `com.apple.security.cs.allow-jit`; electron-builder adds it by default.
5. Build. electron-builder signs, sends the app to Apple with `notarytool`, and attaches ("staples") the result:
   ```bash
   export APPLE_API_KEY=/safe/place/AuthKey_XXXX.p8
   export APPLE_API_KEY_ID=XXXX
   export APPLE_API_ISSUER=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   npm run dist:mac
   ```
6. Check the app:
   ```bash
   codesign --verify --deep --strict --verbose=2 "/path/to/Pawmatch.app"
   spctl -a -vvv -t exec "/path/to/Pawmatch.app"     # expect: Notarized Developer ID
   xcrun stapler validate "/path/to/Pawmatch.app"
   ```
7. If notarization fails, read the reason: `xcrun notarytool log <submission-id> --key "$APPLE_API_KEY" --key-id "$APPLE_API_KEY_ID" --issuer "$APPLE_API_ISSUER"`
8. Test on a **second** Mac, with the file downloaded from the internet.

### 7.2 Windows: choose one

**Option 1: Azure Artifact Signing** (before: Trusted Signing). No hardware, works in CI.
It is open only to some countries, and the rules for individuals are stricter. **Check this first.**

1. Create a signing account, complete identity validation, create a certificate profile.
2. Give your app registration the signer role for that profile.
3. Fill `win.azureSignOptions`: `publisherName`, `endpoint`, `codeSigningAccountName`, `certificateProfileName`.
4. Set `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, then run `npm run dist:win`.

**Option 2: OV certificate.** The private key must be on a USB token or in a cloud HSM.

1. Buy the certificate, plug in the token, and find its thumbprint: `certutil -user -store My`
2. Set `win.signtoolOptions.certificateSha1` to the thumbprint and run `npm run dist:win`.
   electron-builder then signs the app **and** the installer. Signing only the installer is not enough.
3. The command behind it, for a single file:
   ```bat
   signtool sign /sha1 <thumbprint> /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 "<file>.exe"
   ```

Check both: `signtool verify /pa /v "<file>.exe"`. Always use a timestamp, or the signature ends with the certificate.
SmartScreen may still warn until enough people have downloaded the app. That is normal.

### 7.3 Linux

Linux does not need signing to run. We publish checksums with a GPG signature:

```bash
npm run dist:linux
cd release
sha256sum *.AppImage *.deb > SHA256SUMS
gpg --armor --detach-sign SHA256SUMS      # makes SHA256SUMS.asc
gpg --verify SHA256SUMS.asc SHA256SUMS    # users run this, then: sha256sum -c SHA256SUMS
```

Publish your public key in a second place, for example on your GitHub profile.

## 8. Release decision

| Go | No-go |
|---|---|
| All of A, B, C and E pass | Any lost user decision |
| D, F, G and H have no blocking problem | Any network traffic in v1.0 |
| Known problems are written in the release notes | Any text that suggests a real adoption |
