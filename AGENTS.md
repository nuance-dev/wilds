# For agents

**If someone asked you to install or set up Wilds, follow [INSTALL.md](INSTALL.md).**

The rest is for working on the code.

- `src/` is the local app: Node 22 or Bun, no dependencies. `src/apps/` has one file per agent
  app, `src/world.js` turns what they report into the shape in [docs/world.md](docs/world.md).
- `web/` is the world. `web/live.js` is its only line to `src/`.
- `skills/` and `plugin/` are what connecting an app adds to it.
- Run it with `node bin/wilds.js`. Set `WILDS_HOME` to a spare folder to keep it apart from a
  Wilds you use.
- `npm test` is quick. `npm run test:real` drives the real Claude Code, Codex and OpenCode in a
  throwaway home folder with a stand-in AI, so it needs them installed but no account.
- Words on screen are few, plain and true. If an app can't do something, `src/means.js` says so.
- Read [CONTRIBUTING.md](CONTRIBUTING.md) before you commit: nothing personal goes into git.
