# How it works

Wilds is one program on your computer. It opens a page in your browser that only you can open.

## What it reads

The conversations Claude Code, Codex and OpenCode already keep on this computer, from the last
week, and the newest one of every project from the last month. Pictures, videos, pages and documents in the project folders those agents worked in, made
while they were working, and files those agents opened or named. It never searches your whole
home, Desktop, Documents or Downloads folder.

## What it changes

Its own folder, `~/.wilds`, and one icon. Connecting an app adds what `wilds connect --plan` says.
`wilds disconnect` takes that back, `wilds uninstall` removes everything.

## What leaves your computer

Nothing, from Wilds. Your agents talk to their own AI company as they always do, and Wilds never
sees your logins. Two things use that same AI through your own app: messages you send to an
agent, and tidying names, which sends project and task titles. Tidying is a switch.

A page an agent made may load things from the internet when it is shown, as in any browser.

## More

- Another agent that can run commands can join: `wilds log "Map is ready" --as "map painter"`.
- The two [skills](../skills) ask your agents for short log lines and pictures. Both are optional.
- `wilds help` lists every command. The world reads one [simple shape](world.md).

## Work on it

```sh
git clone https://github.com/nuance-dev/wilds
cd wilds
node bin/wilds.js
```

Node 22 or newer, no dependencies. Read [CONTRIBUTING.md](../CONTRIBUTING.md) first.
