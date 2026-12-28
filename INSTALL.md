# Install Wilds for someone

For an AI agent whose person said "Install Wilds". Keep what you say to them short.

**1. Install.** Say: "This downloads one file into `~/.wilds` and adds an icon. Nothing else changes yet."

Mac or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/nuance-dev/wilds/main/install.sh | sh -s -- --no-open
```

Windows, in PowerShell:

```powershell
$env:WILDS_NO_OPEN = 1; irm https://raw.githubusercontent.com/nuance-dev/wilds/main/install.ps1 | iex
```

If your sandbox blocks it, ask to run it outside. If there is no download for this system and
Node 22 or newer is here, clone the repository to a folder that will stay, and use
`node <folder>/bin/wilds.js` wherever these steps say `wilds`.

**2. Ask.** Run this. It changes nothing. Show what it prints, and ask which apps to connect.

```sh
~/.wilds/bin/wilds connect --plan
```

On Windows the command is `%USERPROFILE%\.wilds\bin\wilds.cmd`.

**3. Connect** only what they agreed to, then open it:

```sh
~/.wilds/bin/wilds connect claude codex opencode
~/.wilds/bin/wilds
```

Their browser opens. Without a browser it prints a link that works once, for two minutes, on
this computer.

**4. Check** with `~/.wilds/bin/wilds agents`, then tell them, in a line or two:

- how many agents and projects are in
- Claude Code and OpenCode windows that were already open need a restart before they hear Wilds
  (you too, if you are one)
- how to undo it: `~/.wilds/bin/wilds uninstall`

You can offer `~/.wilds/bin/wilds tidy`. It gives clearer names using their own AI, and sends it
project and task titles, so ask first.

If a step fails, say which one and show the message. `~/.wilds/wilds.log` has more.
