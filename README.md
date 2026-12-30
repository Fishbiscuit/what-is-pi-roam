# What is Pi Roam?

This deck is for everyone who’s been asking, “What is Pi Roam?” You can ask the deck, too.

- [Read the deck](https://fishbiscuit.github.io/what-is-pi-roam/)
- [Public deck JSON for Pi](https://fishbiscuit.github.io/what-is-pi-roam/deck.json)
- [Contribute a slide](CONTRIBUTING.md)

## Read with your Pi

Open **Ask Pi** from the first slide and pick a starter question. On browsers with WebGPU and 16-bit shader support, select **Download local model** to ask questions about the slide without an account. The first run downloads about 300 MB and runs Qwen in the tab. Chat and view changes are temporary. The top bar links to the optional Roam Slides plugin and a copyable prompt for proposing a slide on GitHub.

The browser deck uses Piphilology’s native Slides editor for the menus, toolbar, filmstrip, canvas and slideshow. The published deck opens in read-only mode.

Give any Pi with web access the `deck.json` link. It contains the slide order, slide text, artwork references and the Git commit that produced this edition. Ask it to quote the slide and return its `url` so you can follow the answer.

If your Pi can drive your browser, ask it to navigate your existing reader tab to the matching `url`. Each URL selects a stable slide ID in that tab. Your browsing position is local to your tab.

## Publish

Each source slide lives in `slides/`. `deck.source.json` sets the order of the introductory slides. New contributions follow the introductory slides. The protected `main` branch is the published source. Its deployment generates `deck.json` and the reader from the same commit.

Build a local preview using Node 22 or newer. From the Piphilology workspace the build uses the shared `slides-app/` source. A standalone release can build from the matching `native-slides-source/` snapshot. Installing the browser runtime includes it in the static build for on-device chat.

```sh
npm ci --ignore-scripts
node scripts/build.mjs
python3 -m http.server --bind 127.0.0.1 --directory dist 8787
```

About Pi Roam. [Pi Roam](https://pi.dev/roam) · [Roles, sessions and plugins](https://github.com/earendil-works/pi/blob/main/apps/roam/docs/pi-roam.md) · [Radius Roaming](https://radius.earendil.com/docs/roaming)

Plugin Map example and artwork by Fishbiscuit. [Pi Roam Plugin Map](https://lab.fishbiscuit.me/pi-roam-map/)

Kin screenshot from Lim H.’s demo and Mario Zechner’s quote post. [Lim H.](https://x.com/limdauto/status/2135557969341268197) · [Mario Zechner](https://x.com/badlogicgames/status/2135571269596893351)
