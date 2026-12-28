# Install Wilds for someone

These steps are for an AI agent whose person said "Install Wilds". People can use the
[one-line install](README.md#install) instead.

Wilds is a local app that shows every AI agent on this computer in a 3D world in the browser.
It has no account and no server of its own. Everything it adds is in `~/.wilds`, plus one icon,
until step 3.

## 1. Install

Tell the person, in a line or two, what you are about to do: download one file from this
repository's releases into `~/.wilds`, add an icon, and change nothing else yet. Then run it.

Mac or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/nuance-dev/wilds/main/install.sh | sh -s -- --no-open
```

Windows, in PowerShell:

```powershell
$env:WILDS_NO_OPEN = 1; irm https://raw.githubusercontent.com/nuance-dev/wilds/main/install.ps1 | iex
```

Your sandbox may block this. If so, ask for permission to run it outside. If there is no
download for this system, and Node 22 or newer is here, clone the repository to a folder that
will stay, and use `node <folder>/bin/wilds.js` wherever these steps say `wilds`.

## 2. Look

The command is `~/.wilds/bin/wilds` (`%USERPROFILE%\.wilds\bin\wilds.cmd` on Windows).

```sh
~/.wilds/bin/wilds status
~/.wilds/bin/wilds connect --plan
```

The first says which agent apps are here. The second says what connecting each one would
change, and changes nothing.

## 3. Ask, then connect

Show the person that plan as it is printed and ask which apps to connect. Without connecting, Wilds can only
watch some of them. Connect only what they agree to:

```sh
~/.wilds/bin/wilds connect claude codex opencode
```

## 4. Open

```sh
~/.wilds/bin/wilds
```

This opens their browser. If there is none here, it prints a link instead: it works once, for
two minutes, on this computer only. Check with `~/.wilds/bin/wilds agents` that their agents are
there. You may be missing until your own app is restarted.

## 5. Say what is true

- How many agents and projects are in, and from which apps.
- Claude Code and OpenCode windows that were open before must be restarted before Wilds can
  talk to them. Codex needs nothing.
- `~/.wilds/bin/wilds tidy` gives projects and agents clearer names with their own AI. It sends
  project and task titles to it. Offer it, don't run it unasked.
- To undo the connections: `~/.wilds/bin/wilds disconnect`. To remove everything:
  `~/.wilds/bin/wilds uninstall`.

If a step fails, say which one and show the message. `~/.wilds/wilds.log` has more.
