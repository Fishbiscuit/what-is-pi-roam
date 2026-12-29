# Contribute a slide

Anyone with a GitHub account can propose a new slide or a change to an existing one. Each pull request changes one slide file. You can open as many pull requests as you like.

## Ask your own Pi

Choose **Slides plugin** in the top bar and unzip it. In your Pi Roam, open **Plugins → Add plugin**, select the extracted folder, and turn it on. Open **What is Pi Roam?** and draft a slide. Use **Open pull request** once you’ve reviewed it. The plugin uses your own Pi’s model and the GitHub CLI login on the machine running Pi Roam.

## Use GitHub

You can paste this into a coding agent that has access to your GitHub account.

> Help me add one slide to https://github.com/Fishbiscuit/what-is-pi-roam. Ask me what I made and why it matters. Read CONTRIBUTING.md. Draft a short title and two plain sentences in one new slide JSON file. Show me the draft. After I approve, use my GitHub account to open a pull request from my fork against main. Leave the other slides unchanged.

You can also do it in your browser.

1. Sign in to GitHub, open the repository, and choose **Fork** to make your own copy. [Fishbiscuit/what-is-pi-roam](https://github.com/Fishbiscuit/what-is-pi-roam)
2. In your fork, open `slides/`. For an existing slide, open its JSON file and click the pencil icon. Keep its filename and `id`. For a new slide, choose **Add file → Create new file** and use a unique lowercase name like `my-roam-example.json`. Match the `id` to the part before `.json`, using letters, numbers and hyphens.
3. Choose **Commit changes** and create a new branch for your proposal. Open a pull request from that branch into `Fishbiscuit/what-is-pi-roam:main`. Check **Files changed** for your slide, and add a sentence about what you’re proposing. The pull request is public. [Create a pull request from a fork](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request-from-a-fork)

Here’s what `slides/my-roam-example.json` could look like. The `title` and `body` are plain text.

```json
{
  "id": "my-roam-example",
  "title": "Plan a workshop in Pi Roam",
  "body": "Keep the agenda and draft materials beside the conversation where you worked on them."
}
```

A maintainer reviews each proposal. On a PR you plan to accept, choose **Enable auto-merge** while checks or review are pending. GitHub merges it once **Deck contribution** passes and one maintainer has approved that version. First-time contributors may also need a maintainer to start the workflow. Each merge into `main` rebuilds the public deck and its JSON. [Read the published deck](https://fishbiscuit.github.io/what-is-pi-roam/)
