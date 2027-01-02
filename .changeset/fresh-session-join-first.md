---
"@ai-hero/cookout": patch
---

When the runner replaces a stuck Claude Code session, the new session joins before it gets its first prompt, so its first `cookout` command no longer fails with `not_joined`.
