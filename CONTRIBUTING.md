# Contributing

## Where to start

- Pick a [good first issue](https://github.com/nuance-dev/wilds/labels/good%20first%20issue).
- Add an agent app. Each one is a file in `src/apps/`; `opencode.js` is the shortest full example.
- Fix a translation, or tell us what's wrong on your computer.

AI-written code is welcome if you ran it and can explain it. Run `npm test` before you send it.

## Set up your clone

You need git and Node 22 or newer. Run these once in your clone:

```sh
git config core.hooksPath .githooks
git config user.email "ID+LOGIN@users.noreply.github.com"
```

The first turns on a check that runs before every push. The second keeps your real email out of the history; your own noreply address is on GitHub under Settings, Emails.

## Keep personal data out

Git history is permanent, so the check reads every commit you push. It stops email addresses, home folder paths, links to private chats, keys, and photos that carry camera details. It runs again on GitHub, together with a scan for secrets.

- To block words of your own, such as your name, put them one per line in `.git/private-terms`. Git never uploads that file.
- Save `.blend` files uncompressed. Blender writes folder paths into them, and the check can't read a compressed file.
- Use invented names and data in demos, tests and screenshots.
- If the check stops something that is fine to publish, such as an author's address in a license notice, add that exact text to `.privacy-allow`.

You can run it any time:

```sh
node scripts/check-private.mjs
```
