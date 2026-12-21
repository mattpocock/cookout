---
"@ai-hero/cookout": minor
---

A board installed with `cookout board install` updates itself in place: its update alert gets an Update button for admins, and `cookout board update` does the same from a shell. The update backs up the SQLite file, installs the new version with npm, restarts the service and waits up to 60 s for `/v1/health` to answer with it, rolling back to the old version and the backup when it doesn't; on Postgres it rolls back only when no migration ran. `GET /v1/health` now answers with the `version` the board runs.
