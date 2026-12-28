// What each action really does, app by app. The page shows these words, so they must stay true.
const everyone = {
  praise: 'Tells it: you\'re doing a great job. Add why if you like.',
  scold: 'Tells it: this isn\'t good enough, look again and fix it. Add why if you like.',
  replace: 'Stops it and starts a new agent on the same job, with a short summary of what happened so far.',
  fire: 'Stops it and takes it off the island. Its conversation stays in the app it came from.',
  stop: 'Stops what it is doing. You can talk to it again.',
  hire: 'Starts a new agent in this project, on your own plan in the app you connected.',
}
export const means = {
  claude: {
    ...everyone,
    say: 'It hears you at its next step. If it is idle, this wakes it.',
    stop: 'It stops after the step it is on. You can talk to it again.',
  },
  codex: { ...everyone, say: 'It hears you right away.' },
  opencode: { ...everyone, say: 'It hears you when this step ends. If it is idle, this wakes it.' },
  other: {
    praise: 'Tells it: you\'re doing a great job. It hears this the next time it checks in.',
    scold: 'Tells it: this isn\'t good enough. It hears this the next time it checks in.',
    say: 'It hears you the next time it checks in.',
    fire: 'Takes it off the island. Wilds can\'t stop it: close it in its own app.',
  },
}
