# What is Pi Roam?

A community deck about what Pi Roam is, where it runs, how people share work, and what they can build together. The Plugin Map is one example.

- [Read the deck](https://fishbiscuit.github.io/what-is-pi-roam/)
- [Public deck JSON for Pi](https://fishbiscuit.github.io/what-is-pi-roam/deck.json)
- [Contribute a slide](CONTRIBUTING.md)

## Read with your Pi

Give any Pi with web access the `deck.json` link. It contains the slide order, short slide text, linked Docs text, artwork references and the Git commit that produced this edition. Ask it to quote the slide and return its `url` or `docUrl` so you can follow the answer.

If your Pi can drive your browser, ask it to navigate your existing reader tab to the matching `url`. Each URL selects a stable slide ID in that tab. The `docUrl` opens the same slide’s detailed section. Your browsing position is local to your tab.

## Publish

Each source slide lives in `slides/`. `deck.source.json` sets the order of the introductory slides. New contributor slots follow the introductory slides. The protected `main` branch is the published source. Its deployment generates `deck.json` and the reader from the same commit.

Build a local preview using Node 22 or newer in this repository.

```sh
node scripts/build.mjs
```

About Pi Roam. [Pi Roam](https://pi.dev/roam) · [Roles, sessions and plugins](https://github.com/earendil-works/pi/blob/main/apps/roam/docs/pi-roam.md) · [Radius Roaming](https://radius.earendil.com/docs/roaming)

Plugin Map example and artwork by Fishbiscuit. [Pi Roam Plugin Map](https://lab.fishbiscuit.me/pi-roam-map/)
