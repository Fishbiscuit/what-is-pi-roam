# Contribute a slide

In the Piphilology Roam studio, sign in with GitHub, open your assigned slide, then choose **Community → Prepare pull request**. Review the export and download the JSON. You can send the file and the prepared request to your own Pi. Submitted pull requests are visible to the public.

Each contributor's file is `slides/gh-<numeric GitHub ID>.json`. Keep the ID the same when improving your slide. `title` is the slide heading, `body` is the slide text and `doc` is its detailed Docs section. All three fields are plain text. A PR needs to add or modify just your slide file. A moderator reviews it before it joins the deck.

Your Pi can use the file with the helper below from this repository. The helper previews the change by default. With `--submit` it uses your GitHub CLI sign-in, creates a branch in your fork, and opens the PR. You can also put the file in your fork and open the PR using GitHub's interface. [Opening a pull request from a fork](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request-from-a-fork)

```sh
node scripts/submit-slide.mjs /path/to/gh-123456.json
node scripts/submit-slide.mjs /path/to/gh-123456.json --submit
```

GitHub publishes the next version of the deck and its JSON after a moderator merges the PR. [Read the published deck](https://fishbiscuit.github.io/what-is-pi-roam/)
