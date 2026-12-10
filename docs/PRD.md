# Product requirements (PRD)

Home for: what PawMatch does, for whom, and what it will not do.
Related: [USER_FLOWS](USER_FLOWS.md) for screens and keys, [ROADMAP](ROADMAP.md) for schedule and tests,
[TEAM](TEAM.md) for who owns what.
Back to the [index](../CLAUDE.md).

## 1. Summary

Pet owners want company for their pets: a dog that needs a running partner, a cat owner who wants to swap
tips. Finding the right person through group chats and forums is slow. PawMatch works like a dating app,
but for pet owners: you see one owner and their pets at a time, swipe, and when both sides like each other
you **match**. From a match you can **chat** and plan a **playdate** (a meeting with the pets). The
**PawPal** chatbot helps with how the app works, ideas for activities and safety tips.

**The promise:** in a few swipes you find an owner nearby whose pet suits yours, and you have a date on
the calendar to meet.

PawMatch is a **desktop app** (Electron) for Windows, macOS and Linux. All visible text is in Vietnamese.

### 1.1 Scope of v1.0: one user, fictional profiles

v1.0 has **no server**. The user's own profile, swipes, matches, messages and playdates are stored on
their computer. The other owners in the deck are **sample profiles** that ship with the app, and each one
already "decided" whether it likes the user. That makes matching, chat and playdates fully testable
offline. The interface must say clearly that these are sample profiles ("Hồ sơ mẫu"). A real
multi-user service is Planned (v2.0); see section 7, decision P1.

## 2. Users

| User | Wants | What we give them |
|---|---|---|
| The pet owner (main user) | Find owners nearby with a compatible pet, then meet | Profile, swipe deck sorted by compatibility, match, chat, playdates |
| The new user | Understand the app without reading a manual | Short onboarding, PawPal answers "how do I…?" |
| The keyboard user | Use the app without a mouse | ← Pass, → Like, focus-visible everywhere (see [DESIGN](DESIGN.md) §8) |
| The demo audience (tutor, examiner) | See the whole flow in a few minutes | Sample profiles that match quickly; `npm run dev:web` runs the UI in a browser |

## 3. User stories

Priority: **M** = must have in v1.0, **S** = should have, **C** = could have.
The **Branch** column is the owner from [TEAM](TEAM.md).

| ID | Pri | As a pet owner, I want to… | So that… | Done when | Branch |
|---|---|---|---|---|---|
| US-01 | M | create my profile and add one or more pets | others know who we are | Name, city, interests and at least 1 pet are saved and still there after a restart | `onboarding-profile` |
| US-02 | M | edit my profile and pets later | it stays correct | Changes are saved; the deck re-scores at once | `onboarding-profile` |
| US-03 | S | add a photo of each pet | my card looks real | PNG/JPEG/WebP up to 2 MB is shown on my profile | `onboarding-profile` |
| US-04 | M | see one owner card at a time with their pets and a compatibility score | I decide quickly | One active card with name, city, pets, interests, and the score as "% hợp nhau" | `discover-swipe` |
| US-05 | M | like (swipe right / → / button) or pass (swipe left / ← / button) | I move through the deck | The decision is saved; the card does not appear again | `discover-swipe` |
| US-06 | M | be told when it's a match | I know I can talk to them | "It's a Pawty! 🎉" modal appears when both sides like; CTA "Nhắn tin ngay" opens the chat | `discover-swipe` |
| US-07 | S | filter by species, city and activity | I see only relevant owners | The deck shows only matching cards; the filter survives a restart | `discover-swipe` |
| US-08 | S | undo my last swipe | a slip does not matter | The last card is back; if it created a match, the match is removed too | `discover-swipe` |
| US-09 | M | see all my matches | I can pick who to contact | Grid of matches, newest first, with pet avatar, name and score | `matches-chat` |
| US-10 | M | chat with a match | we can agree on a meeting | Messages are saved, shown in order, still there after a restart | `matches-chat` |
| US-11 | S | unmatch someone | I stop contact | After confirming, the match, its chat and its future playdates are gone | `matches-chat` |
| US-12 | M | create a playdate with a match (activity, place, date/time) | we have a plan | It appears in "Sắp tới", sorted by time | `playdates` |
| US-13 | M | see upcoming and past playdates, and cancel one | I keep track | Past ones move to "Đã qua"; cancelled ones are marked, not deleted | `playdates` |
| US-14 | S | get a reminder before a playdate | I don't forget | An OS notification 1 hour before, while the app is running | `playdates` |
| US-15 | M | ask PawPal questions | I get help without leaving the app | Answers in Vietnamese; works offline with keyword replies when there is no API key | `ai-assistant` |
| US-16 | S | get an opening line suggested for a new match | starting a chat is easier | "Gợi ý câu mở đầu" fills the input; I can edit before sending | `ai-assistant` |
| US-17 | S | get activity ideas for a playdate | we pick something both pets enjoy | Suggestions use both pets' species and energy; one click fills the activity field | `ai-assistant` |
| US-18 | C | delete all my data | I can start fresh | After confirming, the app is back at onboarding | `onboarding-profile` |

## 4. Core features

Every feature has an owner branch, a test, and the thing we gave up to make time for it.

| # | Feature | Branch | Tested by | We gave up |
|---|---|---|---|---|
| F1 | Onboarding and profile (owner + several pets) | `onboarding-profile` | render test + e2e "first start" | Social login, ID verification |
| F2 | Local data store in the main process | `onboarding-profile` | unit tests for validation and file writes | Cloud sync |
| F3 | Swipe deck (drag, buttons, ← →) | `discover-swipe` | render test + e2e | "Super like", rewind beyond one step |
| F4 | Compatibility score and deck ordering (`src/lib/matching.ts`) | `discover-swipe` | `tests/unit/matching.test.ts` | Machine-learned ranking |
| F5 | Match detection and "It's a Pawty!" modal | `discover-swipe` | unit (`isMutualLike`) + render test | Animations beyond the token durations |
| F6 | Match list and unmatch | `matches-chat` | render test | Search and sorting options |
| F7 | One-to-one chat | `matches-chat` | unit (message rules) + render test | Images, voice, read receipts |
| F8 | Playdates: create, list, cancel | `playdates` | unit (date rules) + render test | Shared calendars, maps |
| F9 | Playdate reminder (OS notification) | `playdates` | unit (reminder timing) + manual check | Reminders while the app is closed |
| F10 | PawPal chatbot (Claude, offline fallback) | `ai-assistant` | `tests/unit/assistant.test.ts` + e2e | Voice, image questions |
| F11 | PawPal suggestions: opener, activities | `ai-assistant` | unit with an injected fake client | Automatic sending without the user |

## 5. Edge cases

| # | Situation | What happens |
|---|---|---|
| E1 | First start, no profile | Onboarding opens. Discover, Matches, Chat and Playdates show "Tạo hồ sơ trước nhé" with a button to Profile |
| E2 | The drag is too short or slow | The card springs back. Nothing is saved |
| E3 | The same card is liked twice (double key press) | The second request is refused (`ALREADY_DECIDED`); the first decision stays |
| E4 | The deck is empty | Empty state "Bạn đã xem hết rồi 🐾" with **Xem lại người đã bỏ qua** (clears passes only) |
| E5 | A filter leaves no cards | Empty state that offers **Bỏ bộ lọc** |
| E6 | Undo a like that made a match | The match is removed; if a chat or playdate already exists, Undo is not offered for that swipe |
| E7 | Empty or whitespace-only message | The send button is disabled; nothing is saved |
| E8 | Message longer than 1 000 characters | Input stops at 1 000; a counter shows the limit |
| E9 | Playdate in the past | The form refuses it: "Chọn thời điểm trong tương lai" |
| E10 | Two playdates with the same match at overlapping times | Allowed, but a warning is shown |
| E11 | Unmatch with an upcoming playdate | The confirmation says the playdate will be cancelled too |
| E12 | No `ANTHROPIC_API_KEY`, no internet, or the API fails | PawPal answers with offline keyword replies (`source: 'offline'`). Suggestions show a short default list |
| E13 | The user asks PawPal a medical question | PawPal does not diagnose and advises a vet (system prompt rule) |
| E14 | The data file is damaged | It is renamed and kept; the app starts with empty data and tells the user (see [DATA_SCHEMA](DATA_SCHEMA.md) §5) |
| E15 | The reminder time passes while the app is closed | On next start, playdates that started less than 1 hour ago show one in-app notice; older ones are not reminded |
| E16 | Window at minimum size (960 × 640) | Sidebar 240 px + content stays usable; the card does not overflow |

## 6. Non-goals for v1.0

| Not in v1.0 | Reason |
|---|---|
| Real other users, accounts, login | Needs a server, moderation and personal-data handling (Planned v2.0, decision P1) |
| Buying, selling, breeding or adopting animals | Against the purpose of the product. Never, in any version |
| Payments, premium features | Out of scope for a student project |
| Group chats, group playdates | Keeps chat and playdate rules simple |
| Maps and location tracking | City text is enough to match; no location permission |
| Mobile apps | Different technology and stores |
| PawPal acting on its own (sending messages, booking) | The user always confirms. PawPal only suggests |
| Medical diagnosis | PawPal must refer to a vet |
| Telemetry or analytics | The only network traffic is PawPal and the font (see [SECURITY_AND_OS](SECURITY_AND_OS.md) §4) |

## 7. Product decisions

| ID | Decision | Reason |
|---|---|---|
| P1 | **v1.0 uses sample profiles that ship with the app. Each has a hidden `likesYou` flag and a few canned chat replies.** A real backend is Planned (v2.0) | Lets all five branches build and test real flows with no server; honest as long as the UI labels them "Hồ sơ mẫu" |
| P2 | Compatibility = 50 (shared species) + 30 × shared-interest ratio (Jaccard) + 20 (same city), 0–100. The deck is sorted by it | Simple enough to explain and test; already in `src/lib/matching.ts` |
| P3 | A match needs a like from **both** sides | Nobody gets messages they did not agree to |
| P4 | Undo is one step, and only before a chat or playdate exists | Keeps data consistent; a match that someone has used should not vanish |
| P5 | All AI calls go through the main process; the renderer never sees the key | Electron security rule 2 in CLAUDE.md |
| P6 | PawPal suggestions only fill an input. The user edits and sends | The user stays the author of their messages |
| P7 | Playdate places are free text, with a reminder to pick a public place | No maps in v1.0; safety tip comes from PawPal and the form hint |
| P8 | Cancelled playdates are kept and marked, not deleted | The user can see what happened |

## 8. Success criteria for v1.0

We collect no telemetry, so we check these by hand with at least 5 test users.

| Criterion | Target |
|---|---|
| Profile with one pet created without help | 5 of 5 users, within 2 minutes |
| First match | 5 of 5 users, within 10 swipes (the sample deck is built for this) |
| Playdate created from a match | 4 of 5 users, without a hint |
| Users understand the other profiles are samples | 5 of 5, when asked afterwards |
| PawPal gives a useful answer to "làm sao để hẹn đi chơi?" | Online and offline |
| Data loss | 0 lost profile/match/message/playdate in 20 restarts |
| Accessibility | Whole flow (profile → swipe → chat → playdate) with keyboard only |
