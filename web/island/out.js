// People did not ask to be here. Whoever says so once, in an issue under their own account, is on no island any more, and their own
// repositories have none (.github/workflows/leave-out.yml writes the list). It holds fingerprints, not names.
export const LEAVE = 'https://github.com/nuance-dev/wilds/issues/new?title=Leave%20me%20out&body=Press%20the%20button%20below.%20Your%20account%20is%20taken%20off%20every%20island%20within%20minutes.';
const list = fetch('island/out.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
const mark = async (login) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(login.toLowerCase())))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** of these accounts, those who may be shown */
export async function shown(names) {
  const out = new Set(await list);
  if (!out.size || !crypto.subtle) return names;
  const gone = await Promise.all(names.map(async (n) => out.has(await mark(n))));
  return names.filter((_, i) => !gone[i]);
}
/** what was read, without them. null if it is their own */
export async function without(repos, those = list) {
  const out = new Set(await those);
  if (!out.size || !crypto.subtle) return repos;
  const names = new Set(repos.flatMap((r) => [r.repo.full.split('/')[0], ...r.people.map((p) => p.login), ...r.pulls.map((p) => p.by), ...r.commits.map((c) => c.by)])),
    gone = new Set();
  await Promise.all([...names].map(async (n) => out.has(await mark(n)) && gone.add(n)));
  if (!gone.size) return repos;
  const here = (r) => !gone.has(r.repo.full.split('/')[0]),
    stay = repos.filter(here).map((r) => ({ ...r, people: r.people.filter((p) => !gone.has(p.login)), pulls: r.pulls.filter((p) => !gone.has(p.by)), commits: r.commits.filter((c) => !gone.has(c.by)) }));
  return stay.length ? stay : null;
}
