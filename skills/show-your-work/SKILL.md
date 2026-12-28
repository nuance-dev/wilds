---
name: show-your-work
description: Keep the person who runs you up to date in Wilds with short log lines and pictures of the work. Use at the start of a task, after each result, whenever something visible changes, and before you say you are done.
---

# Show your work

The person watches many agents at once in Wilds. They look at pictures first, read five
words, and move on. Everything you already do is shown without your help. Add only what
the files and commands can't say.

The command is `~/.wilds/bin/wilds` (`%USERPROFILE%\.wilds\bin\wilds.cmd` on Windows). If it is
missing or says Wilds is closed, carry on without it and don't mention it.

## Say what changed

```sh
~/.wilds/bin/wilds log "Checkout is one tap now"
```

- One line, under nine words, about the result: "Night level runs at 60 fps", never "Edited three files".
- Once per result. Three to six lines for an hour of work is plenty.
- If you are not Claude Code, Codex or OpenCode, add `--as "<your job in three words>"`, the
  same words each time. Read what the command prints: the person may have left you a message.

## Show a picture

When the work can be seen, look at it yourself, then share it:

```sh
~/.wilds/bin/wilds show shots/checkout.png "New checkout"
```

- Share the work itself, big and clear: the running screen, the chart, the render. No code, no terminal, no whole desktop.
- Take a fresh one after each visible change. Before and after beats a description.
- Short videos (`.mp4`, `.webm`) and web pages (`.html`) work too.
- A running local page shows itself: start the dev server and let its address appear in the output.
- No picture is fine when there is nothing to see. Never make one up or decorate.
- Leave out passwords, keys, and other people's private details.

## Finish with proof

Before you say it is done, run the check that would fail if you were wrong: the test, the
build, the page opened and used. Then say in one line what is done and what proves it.
Without a check the person sees "says it is done". With one they see "proven".
