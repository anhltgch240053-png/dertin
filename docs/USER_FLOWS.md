# User flows and interface

Home for: screens, layout, gestures, keyboard, tray, menu and window behaviour.
Related: [PRD](PRD.md) for the reasons, [ARCHITECTURE](ARCHITECTURE.md) for the calls behind each action.
Back to the [index](../CLAUDE.md).

## 1. Navigation map

```mermaid
flowchart TD
    Launch([Start the app]) --> Meet
    Meet[Meet - the deck]
    Family[My family]
    Settings[Settings]
    Adopted{{Adopted celebration}}
    Finished[Empty: deck finished]
    NoneLeft[Empty: no pets left in filter]
    EmptyFam[Empty: no family yet]

    Meet <-->|top navigation| Family
    Meet <-->|top navigation| Settings
    Family <-->|top navigation| Settings

    Meet -->|swipe right| Adopted
    Meet -->|swipe left| Meet
    Adopted -->|Keep meeting pets or Esc| Meet
    Adopted -->|See my family| Family
    Adopted -->|Undo| Meet

    Meet -->|last pet decided| Finished
    Meet -->|filter has none left| NoneLeft
    Finished -->|Meet passed pets again| Meet
    NoneLeft -->|Show everyone| Meet

    Family -->|no pets| EmptyFam
    EmptyFam -->|Meet pets| Meet
    Family -->|Return, then confirm| Family
    Settings -->|Start over, then confirm| Settings
```

There are three screens and one overlay. No screen is more than one click away.

## 2. Screen: Meet, wide window (820 px or more)

The whole window has the current pet's colour. Card on the left, story on the right.

```text
+------------------------------------------------------------------------+
|  Pawmatch                         [ Meet ]   My family (3)   Settings   |
|  (Everyone)  Dogs  Cats  Rabbits  Birds  Hamsters  Tortoises          |
|                                                                        |
|     +------------------------+                                         |
|     |                        |      Bio: two or three sentences,       |
|     |                        |      in large type.                     |
|     |     animal drawing     |                                         |
|     |         (SVG)          |                                         |
|     |                        |      Traits  [gentle] [curious]         |
|     |                        |      Needs   A quiet home...            |
|     |                        |      Energy  * * * - -                  |
|     |  Name    Breed, age    |      About   Male, small                |
|     +------------------------+                                         |
|                                                                        |
|        (Undo)  (Pass)  (Adopt)                                         |
+------------------------------------------------------------------------+
```

## 3. Screen: Meet, narrow window (under 820 px)

One column. The story is below the card and the buttons.

```text
+----------------------------------+
|  Meet    My family (3)  Settings |
|  (Everyone) Dogs Cats ...        |
|  +----------------------------+  |
|  |       animal drawing       |  |
|  |  Name          Breed, age  |  |
|  +----------------------------+  |
|     (Undo)  (Pass)  (Adopt)      |
|  Bio...                          |
|  Traits, energy, needs           |
+----------------------------------+
```

## 4. Other screens

**Adopted celebration** (overlay, after every adopt)

```text
+----------------------------------+
|    name tag, swings into place   |
|     "Biscuit is coming home"     |
|      "He will need: ..."         |
|     [ Keep meeting pets ]        |   <- has focus, so Enter works
|     [ See my family ]   Undo     |
+----------------------------------+
```

**My family**: newest first. A click on a pet opens its profile, which holds **Return**.
**Settings**: three items, and a note that every pet is made up.

```text
+--------------- My family ---------------+  +------------ Settings -------------+
|    (portrait)      (portrait)           |  | Animals to show     [Everyone v]  |
|     Biscuit          Pepper             |  | Keep running when closed    [x]   |
|   Home since       Home since           |  | Start over          [Start over]  |
|   10 Dec 2026      9 Dec 2026           |  |                                   |
+-----------------------------------------+  +-----------------------------------+
```

The browser demo hides **Keep running when closed**, because it has no tray.

Confirmations appear inside the page. The app never uses system pop-up dialogs for them.

| Action | Asks for confirmation? | After confirming |
|---|---|---|
| Return a pet | Yes | The pet leaves the list. The count goes down by one |
| Start over | Yes | Swipes and settings are deleted. All 16 pets are in the deck |
| Pass, Adopt, Undo, Meet passed pets again | No | Immediate |

Empty states:

| State | When | Main button |
|---|---|---|
| Deck finished | Every pet has a decision | Meet passed pets again |
| Filter empty | The chosen species has no undecided pets | Meet passed pets again, or Show everyone |
| Empty family | Nothing adopted yet | Meet pets |

Wireframe names and wording are examples. The final words are in `src/renderer/`.

## 5. Swipe rules

| Rule | Value |
|---|---|
| Distance that commits | more than 110 px, left or right |
| Speed that commits (a flick) | more than 0.6 px per ms, after at least 24 px, still moving in that direction |
| Neither reached | The card springs back; nothing is saved |
| Rotation while dragging | up to 14 degrees, in the drag direction |
| Label on the card | "Adopt" (right) or "Pass" (left) fades in as you drag |
| Background while dragging | blends from this pet's colour toward the next pet's colour |
| Reduced motion on | no rotation, no fly-out; the swipe itself still works |

The decision is saved when the card is released, not at the end of the animation.

## 6. Keyboard

| Key | Action | Works when |
|---|---|---|
| Right arrow | Adopt | Meet is open, no overlay |
| Left arrow | Pass | Meet is open, no overlay |
| Z, or Ctrl+Z (macOS Cmd+Z) | Undo one swipe | Any screen through the menu |
| Ctrl/Cmd+1 | Go to Meet | Always |
| Ctrl/Cmd+2 | Go to My family | Always |
| Ctrl/Cmd+comma | Go to Settings | Always |
| Enter | "Keep meeting pets", or press the focused button | Overlay or dialog open |
| Esc | Close the overlay or dialog | Overlay or dialog open |
| Tab, Shift+Tab | Move focus | Always |

Two rules for developers:

1. **One press, one action.** The page handles keys first and calls `preventDefault()`, so the menu's copy of the
   same shortcut does not also run. Keep it that way, or one Ctrl/Cmd+Z will undo two swipes.
2. **Focus goes somewhere sensible.** When an overlay opens, focus moves into it. When it closes,
   focus returns to the screen below.

## 7. Window

| Property | Value |
|---|---|
| Default size | 1080 x 760 |
| Minimum size | 400 x 640 |
| Layout change | at 820 px wide |
| Number of windows | one |

```mermaid
stateDiagram-v2
    [*] --> Visible: start the app
    Visible --> Hidden: close, when the tray works and closeToTray is on
    Hidden --> Visible: tray click, tray menu, or second launch
    Visible --> [*]: close, when closeToTray is off or there is no tray
    Visible --> [*]: Quit
    Hidden --> [*]: Quit
```

With `closeToTray` off, closing the window quits on **all** systems in v1.0. This includes macOS,
where apps normally stay in the Dock. We chose the simpler rule on purpose.

## 8. Tray

| Menu item         | Result                             |
| ----------------- | ---------------------------------- |
| Open Pawmatch     | Shows and focuses the window       |
| My family (count) | Shows the window on My family      |
| Settings          | Shows the window on Settings       |
| Quit Pawmatch     | Quits, even if `closeToTray` is on |

Left click on the icon opens the window on Windows and Linux. On macOS a click opens the menu.
OS differences are in [SECURITY_AND_OS](SECURITY_AND_OS.md) section 5.

## 9. Application menu

| Menu                                      | Items                                      |
| ----------------------------------------- | ------------------------------------------ |
| Pawmatch (macOS) or File (Windows, Linux) | Settings, Quit                             |
| Edit                                      | Undo swipe                                 |
| View                                      | Meet, My family, Reload (development only) |
| Window                                    | Standard window items                      |
| Help                                      | About                                      |

Menu and tray items send one of these words to the page through the `app:command` event:
`view:meet`, `view:family`, `view:settings`, `undo`.

## 10. Accessibility requirements

| Requirement | How to check |
|---|---|
| Text contrast is 4.5:1 or more on all 16 pet colours | Contrast checker, pet by pet |
| Everything works without a mouse | Unplug the mouse and do checklist B in [ROADMAP](ROADMAP.md) |
| Focus is always visible | Press Tab through every screen |
| Colour is never the only signal | "Adopt" and "Pass" are also written as words |
| Each drawing has a text description | Screen reader reads the pet's name and breed |
| Reduced motion is respected | Turn it on in the OS and swipe |
