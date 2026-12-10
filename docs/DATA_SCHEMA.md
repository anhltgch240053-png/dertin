# Data and storage

Home for: database tables, file locations, caching and offline sync.
Related: [ARCHITECTURE](ARCHITECTURE.md) for the Pet object and the API.
Back to the [index](../CLAUDE.md).

## 1. Where the files are

Electron calls the app's data folder `userData`.


| System  | `userData` folder                        |
| ------- | ---------------------------------------- |
| macOS   | `~/Library/Application Support/Pawmatch` |
| Windows | `%APPDATA%\Pawmatch`                     |
| Linux   | `~/.config/Pawmatch`                     |



| File in `userData`                   | What it is                                                               |
| ------------------------------------ | ------------------------------------------------------------------------ |
| `Pawmatch.db`                        | The database                                                             |
| `Pawmatch.db-wal`, `Pawmatch.db-shm` | SQLite working files. Normal while the app runs. Never delete them alone |
| `Pawmatch.corrupt-<timestamp>.db`    | A damaged database that the app kept (section 5)                         |
| other folders                        | Created by Electron itself. We do not use them                           |


The pet list ships inside the app as `src/shared/pets.json`. It is read-only.

**Careful:** `npm start` and an installed Pawmatch can use the same folder. Testing in development then
changes your real data.

## 2. Database settings


| Setting        | Value                               | Why                                                        |
| -------------- | ----------------------------------- | ---------------------------------------------------------- |
| Library        | `node:sqlite`, class `DatabaseSync` | Built in. Calls are synchronous, which is fine for 16 pets |
| `journal_mode` | `WAL`                               | Safe if the app crashes                                    |
| `foreign_keys` | `ON`                                | SQLite does not check references without it                |
| `user_version` | `1`                                 | The schema version                                         |


## 3. Tables

```mermaid
erDiagram
    pets ||--o| swipes : "has at most one"
    pets {
        TEXT id PK
        TEXT name
        TEXT species
        INTEGER position
    }
    swipes {
        INTEGER id PK
        TEXT pet_id FK
        TEXT decision
        TEXT created_at
    }
    settings {
        TEXT key PK
        TEXT value
    }
```

```sql
CREATE TABLE pets (
  id          TEXT    NOT NULL PRIMARY KEY,
  name        TEXT    NOT NULL,
  species     TEXT    NOT NULL CHECK (species IN ('dog','cat','rabbit','bird','hamster','tortoise')),
  breed       TEXT    NOT NULL,
  age_months  INTEGER NOT NULL CHECK (age_months >= 0),
  sex         TEXT    NOT NULL CHECK (sex IN ('male','female')),
  size        TEXT    NOT NULL CHECK (size IN ('small','medium','large')),
  energy      INTEGER NOT NULL CHECK (energy BETWEEN 1 AND 5),
  bio         TEXT    NOT NULL,
  traits      TEXT    NOT NULL,
  needs       TEXT    NOT NULL,
  color       TEXT    NOT NULL,
  art         TEXT    NOT NULL,
  position    INTEGER NOT NULL
);
CREATE TABLE swipes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pet_id      TEXT    NOT NULL UNIQUE REFERENCES pets(id) ON DELETE CASCADE,
  decision    TEXT    NOT NULL CHECK (decision IN ('adopt','pass')),
  created_at  TEXT    NOT NULL
);
CREATE TABLE settings (
  key         TEXT    NOT NULL PRIMARY KEY,
  value       TEXT    NOT NULL
);
```

`pets.traits` is a JSON array, `pets.art` a JSON object, `settings.value` any JSON value.
`pets.position` is the order in the deck. `swipes.created_at` is ISO 8601 in UTC.

The real statements are in `src/main/db.js`. If they differ from this page, the code wins: fix this page.

Three design points:

1. **There is no "family" table.** A pet is in the family if it has a swipe with `decision = 'adopt'`.
 One fact is stored once, so the two screens cannot disagree.
2. **`pet_id` is UNIQUE.** The database itself refuses a second decision. This is where
 `ALREADY_DECIDED` comes from.
3. **`swipes.id` gives the order for Undo.** Do not use `created_at`; the computer's clock can change.

Column names use `snake_case`. JavaScript uses `camelCase`. `db.js` translates
(`age_months` becomes `ageMonths`).

## 4. Actions and their SQL

The statements below show the idea; the exact text is in `src/main/db.js`.


| Action                 | Effect                                                                          |
| ---------------------- | ------------------------------------------------------------------------------- |
| Get the deck           | `SELECT` pets with no row in `swipes`, filtered by species, `ORDER BY position` |
| Swipe                  | `INSERT INTO swipes`                                                            |
| Undo                   | `DELETE` the swipe with the highest `id`                                        |
| List the family        | `SELECT` pets that have an `adopt` swipe, newest first                          |
| Return a pet           | `DELETE` that pet's `adopt` swipe                                               |
| Meet passed pets again | `DELETE FROM swipes WHERE decision = 'pass'`                                    |
| Reset                  | `DELETE` all rows from `swipes` and `settings`                                  |
| Launch                 | Insert each pet from `pets.json`, or update it if the `id` exists               |


Settings:


| Key           | Values                                                                     | Default when there is no row |
| ------------- | -------------------------------------------------------------------------- | ---------------------------- |
| `species`     | `"all"`, `"dog"`, `"cat"`, `"rabbit"`, `"bird"`, `"hamster"`, `"tortoise"` | `"all"`                      |
| `closeToTray` | `true`, `false`                                                            | `true`                       |


Values are JSON, so the species is saved with its quotation marks: `"cat"`.

## 5. When the database is damaged

1. SQLite reports that `Pawmatch.db` is damaged (`SQLITE_CORRUPT` or `SQLITE_NOTADB`). A locked file, a full
 disk or a newer schema is **not** damage: the app shows an error, quits, and changes nothing.
2. It renames the file to `Pawmatch.corrupt-<timestamp>.db`. It never deletes it.
3. It creates a new database and adds the 16 pets.
4. The app starts and tells the user where the old file is.

Developer note: the `-wal` and `-shm` files belong to the damaged database, so they are renamed with it. This is in checklist E in [ROADMAP](ROADMAP.md).

## 6. Changing the schema

v1.0 is schema version 1, so it needs no migrations. For every later change:

1. Increase `user_version` by one.
2. Write a migration from the previous version, inside one transaction.
3. Add a test in `tests/db.test.js` that opens a database of the old version.
4. If the file has a **higher** version than the app knows, the app refuses to open it and leaves it
 alone. This works in v1.0 and has a test.

Note: SQLite cannot change a `CHECK` rule. A seventh species needs a new `pets` table and a copy of the rows.

## 7. Cache and sync in v1.0

There is none. All data is local, and the app behaves the same with or without a connection.
Everything below is **Planned (v1.1)**.

## 8. Planned (v1.1): live catalogue

### 8.1 Schema version 2

```sql
-- Planned (v1.1). Not in the code.
ALTER TABLE pets ADD COLUMN source TEXT NOT NULL DEFAULT 'demo';        -- 'demo' or 'shelter'
ALTER TABLE pets ADD COLUMN status TEXT NOT NULL DEFAULT 'available';
ALTER TABLE pets ADD COLUMN photo_url TEXT;
ALTER TABLE pets ADD COLUMN updated_at TEXT;

CREATE TABLE outbox (
  id              TEXT PRIMARY KEY NOT NULL,   -- UUID, also the Idempotency-Key
  pet_id          TEXT NOT NULL,
  payload         TEXT NOT NULL,               -- JSON body of POST /v1/applications
  state           TEXT NOT NULL CHECK (state IN ('waiting','sending','sent','failed','expired')),
  attempts        INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT NOT NULL,
  last_error      TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE sync_state (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE image_cache (
  url TEXT PRIMARY KEY NOT NULL, file TEXT NOT NULL,
  bytes INTEGER NOT NULL, last_used_at TEXT NOT NULL
);
```

Shelter pets have no drawing. `color` and `art` cannot be empty, so the sync code chooses a colour from a
fixed list and stores `{}` as art. Demo pets and shelter pets are never mixed in one deck.

### 8.2 Reading: shelter to app


| Rule                    | Detail                                                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| When                    | At launch, then every 30 minutes while the app runs                                                                           |
| First time              | Read every page of `GET /v1/pets`                                                                                             |
| Later                   | Send `updated_since`                                                                                                          |
| Saving the time         | Save `server_time` from the **first** page, and only after the **last** page is stored. A broken sync is then simply repeated |
| Conflict                | The shelter wins for pet details. The user wins for swipes                                                                    |
| Pet no longer available | Hide it from the deck. Keep the row if the user swiped it                                                                     |
| Offline                 | Show the saved pets with "Last updated ..."                                                                                   |


### 8.3 Writing: app to shelter


| Rule                                  | Detail                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| A row is created                      | When the user presses **Send application**, never on a swipe                               |
| Undo before sending                   | Removes the swipe. Nothing was sent                                                        |
| Undo while `waiting`                  | Deletes the row in the same transaction                                                    |
| Undo after `sending` or `sent`        | Not possible in the app. Show how to contact the shelter                                   |
| Order                                 | Oldest first, one at a time                                                                |
| Retry                                 | After 1, 5, 15 and 60 minutes, then every 6 hours                                          |
| Give up                               | After 7 days: state `expired`, and ask the user. An old application must not be a surprise |
| Permanent errors (400, 404, 409, 422) | State `failed` at once. No retry                                                           |
| Wrong token (401)                     | Pause the whole queue. Not counted as an attempt                                           |
| App crash while `sending`             | At launch, change it back to `waiting`. The idempotency key prevents a double application  |
| After `sent`                          | Remove personal details from `payload` after 30 days                                       |


### 8.4 Image cache


| Rule          | Detail                                                      |
| ------------- | ----------------------------------------------------------- |
| Folder        | `<userData>/images/`                                        |
| File name     | SHA-256 of the URL. Never a name from the server            |
| Accept        | WebP, JPEG or PNG; up to 2 MB; from the shelter host only   |
| Limit         | 200 MB in total. Delete the least recently used files first |
| Missing image | Show the species drawing from `art.js`                      |
