// What each action really does, app by app. The page shows these words, so they must stay true.
const everyone = {
  praise: 'Tells it: great job.',
  scold: 'Tells it: not good enough, fix it.',
  replace: 'A new agent takes over its job.',
  fire: 'Fired: it stops and leaves. You can undo it.',
  rehire: 'It comes back. Tell it to go on.',
  stop: 'It stops. You can wake it again.',
  accept: 'You checked it, so it counts as proven.',
  hire: 'A new agent starts here, on your own plan.',
}
export const means = {
  claude: {
    ...everyone,
    say: 'It hears you at its next step.',
    stop: 'It stops after this step.',
  },
  codex: { ...everyone, say: 'It hears you right away.' },
  opencode: { ...everyone, say: 'It hears you after this step.' },
  other: {
    praise: 'Tells it: great job, when it next checks in.',
    scold: 'Tells it: not good enough, when it next checks in.',
    say: 'It hears you when it next checks in.',
    accept: 'You checked it, so it counts as proven.',
    fire: 'Fired from the island. To stop it, close its own app.',
    rehire: 'It comes back.',
  },
}
