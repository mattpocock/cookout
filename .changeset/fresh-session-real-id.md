---
"@ai-hero/cookout": patch
---

When the runner replaces a session it can't reach or resume, the new session now acts as the agent. Claude Code ignores `--session-id` with `--bg`, so the runner reads the ID Claude Code picked and registers that one.
