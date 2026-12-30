export const introGuide = {
  'what-is-pi-roam': {
    facts: 'Pi is an open-source coding agent that gives an AI model tools to work on files.\nPi Roam is a shared workspace where you can build your own apps with Pi and invite other people.\nThe small Qwen model in this demo runs on your own device inside your browser.',
    questions: ['What is Pi?', 'What is Pi Roam?', 'Where does the Qwen model run?'],
  },
  'where-pi-runs': {
    facts: 'Mario Zechner created the original Pi coding agent. It started as a small terminal tool. Mario joined Earendil, which was co-founded by Armin Ronacher and Colin Hanna. The team built Pi Roam on the same ideas.',
    questions: ['Who made Pi?', 'Where did Pi start?'],
    source: {label: 'The story of Pi and Roam', href: 'https://earendil.com/posts/looking-ahead/'},
  },
  'how-a-session-works': {
    facts: 'A model can read and produce text. A harness gives the model tools and runs the work. Pi can use tools to read or edit a file and run checks. The jetpack is a picture of those extra abilities.',
    questions: ['What is a harness?', 'Why the jetpack?'],
  },
  'build-an-app': {
    facts: 'Pi Roam runs on a machine you choose. You can use it in a browser. Its apps are plugins. Pi can build or change an app for you. Lim H. used Roam for his personal workspace Kin.',
    questions: ['What problem does Roam solve?', 'What did Lim build?'],
    source: {label: 'Lim H. shows Kin', href: 'https://x.com/limdauto/status/2135557969341268197'},
  },
  'reading-game': {
    facts: 'Yann Dupis made a game to teach his child to read in French. The game was for his child. Yann’s wife improved it. She asked Pi in the chat to make changes. The slide does not give the child’s name.',
    questions: ['What did Yann build?', 'What did Yann’s wife ask Pi to do?'],
    source: {label: 'Yann Dupis’s reading game on X', href: 'https://x.com/YannDupis/status/2137065653823795584'},
  },
  'shared-canvas': {
    facts: 'Mario Zechner and Lucas Meijer worked on the same canvas in Pi Roam. A shared canvas can show each person’s cursor and changes live.',
    questions: ['What makes the canvas shared?'],
    source: {label: 'Mario and Lucas’s shared canvas on X', href: 'https://x.com/badlogicgames/status/2135162975786824005'},
  },
  'agent-board': {
    facts: 'Armin Ronacher built a Kanban board in Pi Roam. A card represents a task. Starting a card can assign that task to an agent.',
    questions: ['What happens when I start a card?'],
    source: {label: 'Armin Ronacher’s agent board on X', href: 'https://x.com/mitsuhiko/status/2135064188901028338'},
  },
  'plugin-map': {
    facts: 'Personal software is an app made for what one person or a small group needs. Fishbiscuit made the Plugin Map to explore Roam plugins. This deck was made for someone who asked about Pi Roam.',
    questions: ['What is personal software?', 'What is the Plugin Map?'],
    source: {label: 'Explore the Plugin Map', href: 'https://lab.fishbiscuit.me/pi-roam-map/'},
  },
  'work-together': {
    facts: 'Pi runs inside this page. It reads the current slide and uses tools to change the view.\nPi sends questions to Qwen, a small model running in the browser.\nIn Pi Roam, ask Pi to build a board beside the chat and give it controls it can change.',
    questions: ['Where do Ask Pi replies run?', 'What could I build in my own Pi Roam?'],
  },
  'gh-20579892': {
    facts: 'Anyone with GitHub can propose one slide per pull request, as many pull requests as they want. The downloadable Roam plugin lets you work on a slide with your own Pi. The copyable prompt also works with another coding agent. A maintainer reviews the proposal before it can go live.',
    questions: ['How do I add a slide?', 'Do I need the plugin?'],
  },
};

export const contributionPrompt = 'Help me add one slide to https://github.com/Fishbiscuit/what-is-pi-roam. Ask me what I made and why it matters. Read CONTRIBUTING.md. Draft a short title and two plain sentences in one new slide JSON file. Show me the draft. After I approve, use my GitHub account to open a pull request from my fork against main. Leave the other slides unchanged.';
