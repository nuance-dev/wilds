# Wilds

**Your AI agents, on islands.**

Every project is an island. Every agent is a creature. When one needs you, it stands up.

**[Play the demo](https://nuance-dev.github.io/wilds)**, nothing to install.

## Install

**Tell your agent:**

```
Install Wilds from https://github.com/nuance-dev/wilds
```

It shows you what each connection changes, and asks before it connects.

**Or do it yourself.** Mac or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/nuance-dev/wilds/main/install.sh | sh
```

Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/nuance-dev/wilds/main/install.ps1 | iex
```

Works with Claude Code, Codex and OpenCode on Mac and Linux, and with Claude Code on Windows.

_Agents: follow [INSTALL.md](INSTALL.md)._

## What it does

- **Shows everything.** Each project and agent it finds on your computer, what it is doing, and the pictures, videos and pages it made.
- **Tells you who needs you.** Working, blocked on you, idle, says it's done, done and checked, or gone quiet.
- **Reaches the real agent.** Answer a question, approve a command, drop a picture, praise, scold, stop, replace, hire. If an app doesn't allow something, Wilds says so.
- **Teaches them to show their work.** Two small [skills](skills) ask your agents for short log lines and pictures instead of walls of text.

Any other agent that can run a command can join with `~/.wilds/bin/wilds log "Map is ready" --as "map painter"`.

## What it changes

Wilds runs on your computer. It has no server and no account, and it never sees your logins. It keeps its files in `~/.wilds`. Your agents talk to their own AI company, as they always do. One optional step, tidying names, sends project and task titles to that same AI through your own app.

To see what connecting would change: `~/.wilds/bin/wilds connect --plan`. To undo everything: `~/.wilds/bin/wilds uninstall`.

## Work on it

```sh
git clone https://github.com/nuance-dev/wilds
cd wilds
node bin/wilds.js
```

Node 22 or newer, no dependencies. Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first commit.

---

Free and open source, [MIT](LICENSE). Built with Claude Opus 5.6. Inspired by xQc's AI office. Not made by, affiliated with or endorsed by him, Anthropic or any company named here.
