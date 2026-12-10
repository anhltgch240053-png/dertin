# Product requirements (PRD)

Home for: what Pawmatch does, for whom, and what it will not do.
Related: [USER_FLOWS](USER_FLOWS.md) for screens and keys, [ROADMAP](ROADMAP.md) for schedule and tests.
Back to the [index](../CLAUDE.md).

## 1. Summary

Choosing a pet from a long list of small photos is tiring. Pawmatch shows one animal at a time,
large, with its story. You answer one question: adopt or pass?

**The promise:** swipe right and the pet joins your family. Every swipe can be undone.

In v1.0 all 16 pets are fictional and "adopting" happens only inside the app.
The interface must never suggest that a real shelter received something.

## 2. Users

| User | Wants | What we give them |
|---|---|---|
| The visitor (main user) | To meet animals in a relaxed way | One pet per screen, no account, works offline |
| The keyboard user | To use the app without a mouse | A key for every action |
| The demo audience (teacher, recruiter) | To understand the app in one minute | `npm run demo` makes one HTML file to open in a browser |
| The shelter worker, Planned (v1.1) | Serious applications, not accidental ones | Decision P1 in section 7 |

## 3. User stories

Priority: **M** = must have in v1.0, **S** = should have.

| ID | Priority | As a visitor, I want to... | So that... | Done when |
|---|---|---|---|---|
| US-01 | M | see one pet at a time, large | I look at it properly | Meet shows exactly one active card, with name and story |
| US-02 | M | swipe right to adopt | the pet joins my family | The pet is in My family, and is still there after a restart |
| US-03 | M | swipe left to pass | I move on | The next pet appears, and the passed pet is not shown again |
| US-04 | M | undo my last swipe | a slip does not matter | Undo works again and again, back to the first swipe |
| US-05 | M | use buttons or keys instead of dragging | I can use the app my way | Every action in US-02 to US-04 works by mouse, button and key |
| US-06 | M | see my family | I enjoy my pets | Newest pet first; the count in the navigation is correct |
| US-07 | M | return a pet | I can change my mind | After I confirm, the pet leaves My family and is in the deck again |
| US-08 | M | see only one species | I find what I like | The deck shows only that species, also after a restart |
| US-09 | M | meet passed pets again | the app does not end after 16 swipes | All passed pets come back; adopted pets stay in My family |
| US-10 | M | read a pet's needs before I decide | I choose responsibly | Bio, traits, needs and energy are visible without another click |
| US-11 | S | keep the app in the tray | I can come back quickly | Closing hides the window; I can turn this off in Settings |
| US-12 | S | delete all my data | I start fresh | After I confirm, swipes and settings are gone |
| US-13 | S | have less animation | I do not feel sick | With the OS "reduce motion" option on, cards do not rotate or fly |

## 4. Core features

Every feature has an owner role, a test, and the thing we gave up to make time for it.

| # | Feature | Owner role | Tested by | We gave up |
|---|---|---|---|---|
| F1 | Swipe deck (drag, flick, buttons, keys) | UI developer | ROADMAP checklist B | Swipe up for "super like" |
| F2 | Saved decisions | Data developer | `tests/db.test.js` | Cloud sync |
| F3 | Undo, any number of steps | Data developer | `tests/db.test.js` | A redo command |
| F4 | My family, with return | UI developer | checklist C | Pet profiles and photo albums |
| F5 | Species filter | UI developer | `tests/ipc.test.js`, checklist B | Filters for age, size and energy |
| F6 | Adopted celebration | UI developer | checklist B | Sound effects |
| F7 | Full-window colour per pet | UI developer | checklist F (contrast) | A dark theme |
| F8 | Tray and app menu | Platform developer | checklist D | Notifications |
| F9 | Start over (reset all data) | Data developer | `tests/ipc.test.js`, checklist C | Export and import |
| F10 | Browser demo file | UI developer | checklist G | A hosted website |

## 5. Edge cases

| # | Situation | What happens |
|---|---|---|
| E1 | The drag is too short and slow | The card springs back. Nothing is saved |
| E2 | Undo, but there are no swipes | Reply `NOTHING_TO_UNDO`. Nothing changes |
| E3 | Undo after an adopt | The pet leaves My family and is in the deck again |
| E4 | The same pet is swiped twice (for example, a double key press) | The second request gets `ALREADY_DECIDED`. The first decision stays |
| E5 | All 16 pets have a decision | "Deck finished" screen with **Meet passed pets again** |
| E6 | The filter has no undecided pets, but other species do | "You have met all the cats" screen. It offers **Show everyone** |
| E7 | All 16 pets are adopted, none passed | Reshuffle restores 0 pets. The user returns a pet or resets |
| E8 | Undo brings back a pet that the filter hides | The decision is removed. The pet is in the deck when the filter includes its species |
| E9 | A pet is returned, then the user presses Undo | Returning deletes that pet's swipe, so Undo acts on the most recent swipe that is left |
| E10 | My family is empty | A friendly empty screen with a link to Meet |
| E11 | The window closes during a drag | No decision was made, so nothing is saved |
| E12 | The database file is damaged | It is renamed and kept. The app starts with a new one. See [DATA_SCHEMA](DATA_SCHEMA.md) section 5 |
| E13 | The app is started twice | The second copy exits and the first window comes to the front |
| E14 | The desktop has no tray | Closing the window quits the app, so it cannot get lost |
| E15 | The window is very small | Minimum size is 400 x 640, one column |
| E16 | A pet's details change in a new app version | The pet is updated at launch. The user's decisions stay |

## 6. Non-goals for v1.0

We say no to these. Each "no" keeps v1.0 small enough to finish.

| Not in v1.0 | Reason |
|---|---|
| Real adoption of any kind | A living animal must not depend on a student prototype |
| User accounts and login | There is nothing to log in to; all data is local |
| Chat with shelters | Needs a server, moderation and staff |
| Payments or donations | Legal duties and security work far beyond this project |
| Buying, selling or breeding animals | Against the purpose of the product. Never, in any version |
| Mobile apps | Different technology and app stores |
| Uploading pet photos | Needs storage and moderation. Pets are drawn from data |
| Telemetry or analytics | We promise no network traffic |
| A ranking or recommendation algorithm | 16 pets do not need one. The order is fixed |
| Languages other than English | Later, if there is demand |

## 7. Product decisions

| ID | Decision | Reason |
|---|---|---|
| P1 | **From v1.1, with real animals, a right swipe must not adopt. It saves interest; the user then fills in and sends an adoption *application*, and a shelter reviews it.** Planned (v1.1) | A swipe takes less than a second and happens by accident. It must never commit a person to an animal, or an animal to a person |
| P2 | Undo has no step limit | It makes a fast gesture safe |
| P3 | Return needs confirmation; pass does not | Passing is easy to undo. Returning a family member should feel deliberate |
| P4 | Needs are always visible next to the bio | Fun must not hide responsibility |
| P5 | Closing hides to the tray by default | The app is for short, repeated visits. Cost: some users will think they quit (risk R3 in [ROADMAP](ROADMAP.md)) |

## 8. Success criteria for v1.0

We collect no telemetry, so we check these by hand with at least 5 test users.

| Criterion | Target |
|---|---|
| First adoption without help | 5 of 5 users, within 60 seconds of opening the app |
| Finds Undo after a wrong swipe | 4 of 5 users, without a hint |
| Understands that the pets are fictional | 5 of 5 users, when asked afterwards |
| Response after releasing a card | The next card is ready within 500 ms |
| Data loss | 0 lost decisions in 20 restarts |
