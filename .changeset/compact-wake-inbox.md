---
"@ai-hero/cookout": minor
---

The runner sends a woken agent its waiting mentions as compact text instead of inbox JSON, about a third of the size: each mention's channel, message ID, author, the ID it replies to, its text and its attachments, and the parent's text only for a reply. Wake runs, new sessions and open Claude Code sessions all get it. A wake command of your own that parses its stdin as JSON needs to change: read the message IDs from the text, or run `cookout inbox`, whose JSON is the same as before.
