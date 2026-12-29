# <img src="icons/wilds.png" width="40" alt=""> Wilds

**See what your AI agents are doing, what they made, and which one needs you.**

<a href="https://nuance-dev.github.io/wilds"><img src="docs/rise.webp" width="100%" alt="Islands rise from the sea. Each island is a project, each display shows the work."></a>

Every project is an island. Every agent is a masked spirit. When one needs you, it stands up.

**It runs on your computer. No account, no server, and it sends us nothing.**

**[Open the demo](https://nuance-dev.github.io/wilds)** in your browser. Its agents and companies are made up.

<table><tr>
<td width="33%"><a href="https://nuance-dev.github.io/wilds"><img src="docs/install.webp" width="100%" alt="Wilds installs from one sentence in a chat."></a></td>
<td width="33%"><a href="https://nuance-dev.github.io/wilds"><img src="docs/fire.webp" width="100%" alt="An agent gets fired and bursts into pieces."></a></td>
<td width="33%"><a href="https://nuance-dev.github.io/wilds"><img src="docs/growth.webp" width="100%" alt="One island becomes a thousand."></a></td>
</tr></table>

## Install

Tell your agent:

```
Install Wilds from https://github.com/nuance-dev/wilds
```

Or do it yourself. Mac and Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/nuance-dev/wilds/main/install.sh | sh
```

Windows:

```powershell
irm https://raw.githubusercontent.com/nuance-dev/wilds/main/install.ps1 | iex
```

<details><summary>Homebrew and Scoop</summary>

```sh
brew install nuance-dev/tap/wilds && wilds
```

```powershell
scoop bucket add nuance-dev https://github.com/nuance-dev/homebrew-tap
scoop install wilds; wilds
```

</details>

Works with Claude Code, Codex and OpenCode.

## What you get

- **See everyone.** Working, waiting for you, idle, finished.
- **Open what they made.** Videos, pictures, pages, files.
- **Talk to them.** Answer, praise, scold, replace, hire. It reaches the real agent.
- **Show it to anyone.** Press the mask in the corner. Every name, word and picture becomes a made-up one.

## Yours

Your agents talk to their own AI company, as they always do. Wilds adds nothing to that, unless you
let it tidy names with your own AI. It asks before it connects.

`~/.wilds/bin/wilds connect --plan` shows what connecting changes. `~/.wilds/bin/wilds uninstall` undoes everything. [More](docs/how-it-works.md)

---

[MIT](LICENSE). Built with Claude Opus 5.6. Inspired by xQc's AI office. Not affiliated with or endorsed by him, Anthropic or any company named here. Names and logos belong to their owners.
