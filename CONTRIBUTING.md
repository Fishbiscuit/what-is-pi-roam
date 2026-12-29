# Contribute a slide

Anyone with a GitHub account can propose a new slide or a change to an existing one. Each pull request changes one slide file. You can open as many pull requests as you like.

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
