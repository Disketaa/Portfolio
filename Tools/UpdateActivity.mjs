import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const username = 'Disketaa';
const profileUrl = 'https://github.com/' + username;
const api = 'https://api.github.com';
const token = process.env.ACTIVITY_GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const dayMs = 86_400_000;
const now = new Date();
const today = now.toISOString().slice(0, 10);
const startDate = new Date(today + 'T00:00:00Z');
startDate.setUTCFullYear(startDate.getUTCFullYear() - 1);
const from = new Date(startDate.getTime() + dayMs).toISOString().slice(0, 10);
const fromTime = from + 'T00:00:00Z';
const toTime = today + 'T23:59:59Z';
const target = join(import.meta.dirname, '..', 'Source', 'Content', 'ActivitySnapshot.json');
const cache = process.env.ACTIVITY_SNAPSHOT_CACHE;

async function request(url, authenticated = false, allowedStatuses = []) {
  const headers = { 'User-Agent': 'DisketaaActivity/1.0' };
  if (authenticated) {
    headers.Accept = 'application/vnd.github+json';
    if (token) headers.Authorization = 'Bearer ' + token;
  }
  const response = await globalThis.fetch(url, {
    headers,
    signal: globalThis.AbortSignal.timeout(20_000),
  });
  if (!response.ok && !allowedStatuses.includes(response.status)) {
    throw new Error('GitHub HTTP ' + response.status + ' for ' + new URL(url).pathname);
  }
  return response;
}

function integer(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid ' + label);
  return value;
}

async function publicCalendar() {
  // Always anonymous: the public profile graph is the scope. It can include
  // anonymized private contribution counts only when the owner publicized them.
  const response = await request(
    profileUrl.replace('github.com/', 'github.com/users/') + '/contributions',
  );
  const html = await response.text();
  const values = new Map();
  const cells =
    /<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/td>\s*<tool-tip\b([^>]*)>([^<]+)<\/tool-tip>/g;
  for (const match of html.matchAll(cells)) {
    const [, date, id, attrs, tooltip] = match;
    if (date < from || date > today) continue;
    if (!attrs.includes('for="' + id + '"')) throw new Error('Calendar tooltip mismatch');
    const count = /^(No|[\d,]+)\s+contributions?\s+on\b/i.exec(tooltip.trim());
    if (!count || values.has(date)) throw new Error('Unrecognized calendar day');
    values.set(
      date,
      count[1].toLowerCase() === 'no'
        ? 0
        : integer(Number(count[1].replaceAll(',', '')), 'day count'),
    );
  }
  const days = [];
  for (let time = Date.parse(fromTime); time <= Date.parse(today + 'T00:00:00Z'); time += dayMs) {
    const date = new Date(time).toISOString().slice(0, 10);
    if (!values.has(date)) throw new Error('Incomplete public calendar: ' + date);
    days.push({ date, count: values.get(date) });
  }
  return days;
}

async function publicCommitCount() {
  // Commit search is scoped to the author's public default-branch commits
  // and author-date, distinct from GitHub profile contributions.
  const query = 'author:' + username + ' author-date:' + from + '..' + today + ' is:public';
  const response = await request(
    api + '/search/commits?per_page=1&q=' + encodeURIComponent(query),
    true,
  );
  const data = await response.json();
  if (data.incomplete_results !== false) throw new Error('Incomplete public commit search');
  return integer(data.total_count, 'public commit count');
}

async function ownedRepositories() {
  const profile = await (await request(api + '/users/' + username, true)).json();
  const count = integer(profile.public_repos, 'public repository count');
  const repos = [];
  for (let page = 1; page <= 100; page++) {
    const url = api + '/users/' + username + '/repos?type=owner&per_page=100&page=' + page;
    const batch = await (await request(url, true)).json();
    if (!Array.isArray(batch)) throw new Error('Invalid public repositories response');
    for (const repo of batch) {
      if (repo.private !== false || repo.owner?.login?.toLowerCase() !== username.toLowerCase()) {
        throw new Error('Unexpected non-public or non-owned repository');
      }
      repos.push(repo);
    }
    if (batch.length < 100) break;
    if (page === 100) throw new Error('Public repository pagination limit');
  }
  if (repos.length !== count) throw new Error('Public repository list changed during refresh');
  return { count, repos };
}

async function repositoryCommits(repo) {
  if (typeof repo.name !== 'string' || typeof repo.html_url !== 'string')
    throw new Error('Invalid repository metadata');
  const url =
    api +
    '/repos/' +
    username +
    '/' +
    encodeURIComponent(repo.name) +
    '/commits?author=' +
    username +
    '&per_page=1&since=' +
    encodeURIComponent(fromTime) +
    '&until=' +
    encodeURIComponent(toTime);
  const response = await request(url, true, [409]);
  if (response.status === 409) return 0; // empty repository, confirmed by API
  const body = await response.json();
  if (!Array.isArray(body) || body.length > 1) throw new Error('Invalid commit page');
  const link = response.headers.get('link') || '';
  const last = link.match(/<([^>]+)>;\s*rel="last"/);
  if (last)
    return integer(Number(new URL(last[1]).searchParams.get('page')), 'repository commit count');
  if (link.includes('rel="next"')) throw new Error('Incomplete commit pagination');
  return body.length;
}

async function rankedRepositories(repos) {
  const rows = [];
  // Four requests at a time; the public REST core allowance is sufficient for
  // this account. An incomplete ranking fails the entire snapshot.
  for (let index = 0; index < repos.length; index += 4) {
    const batch = repos.slice(index, index + 4);
    rows.push(
      ...(await Promise.all(
        batch.map(async (repo) => ({
          name: repo.name,
          url: repo.html_url,
          commits: await repositoryCommits(repo),
          updatedAt: typeof repo.pushed_at === 'string' ? repo.pushed_at : null,
        })),
      )),
    );
  }
  return rows
    .filter((row) => row.commits > 0)
    .sort(
      (a, b) =>
        b.commits - a.commits ||
        (b.updatedAt || '').localeCompare(a.updatedAt || '') ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 5);
}

async function writeSnapshot(path, snapshot) {
  const temporary = path + '.tmp-' + process.pid;
  try {
    await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

function validCachedSnapshot(snapshot) {
  if (
    snapshot.username !== username ||
    snapshot.profileUrl !== profileUrl ||
    snapshot.unavailableReason !== null ||
    !Number.isFinite(Date.parse(snapshot.checkedAt)) ||
    !snapshot.period ||
    !Array.isArray(snapshot.days) ||
    ![365, 366].includes(snapshot.days.length)
  )
    return false;
  const start = Date.parse(snapshot.period.from + 'T00:00:00Z');
  const end = Date.parse(snapshot.period.to + 'T00:00:00Z');
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end !== start + (snapshot.days.length - 1) * dayMs ||
    Date.parse(snapshot.checkedAt) < end ||
    Date.parse(snapshot.checkedAt) > now.getTime()
  )
    return false;
  return (
    snapshot.days.every(
      (day, index) =>
        day.date === new Date(start + index * dayMs).toISOString().slice(0, 10) &&
        Number.isSafeInteger(day.count) &&
        day.count >= 0,
    ) &&
    snapshot.contributions === snapshot.days.reduce((sum, day) => sum + day.count, 0) &&
    Number.isSafeInteger(snapshot.commits) &&
    snapshot.commits >= 0 &&
    Number.isSafeInteger(snapshot.publicRepositories) &&
    snapshot.publicRepositories >= 0 &&
    Array.isArray(snapshot.repositories)
  );
}

async function restoreCache() {
  if (!cache) return;
  try {
    const cached = JSON.parse(await readFile(cache, 'utf8'));
    const committed = JSON.parse(await readFile(target, 'utf8'));
    if (
      validCachedSnapshot(cached) &&
      Date.parse(cached.checkedAt) > (Date.parse(committed.checkedAt) || 0)
    ) {
      await writeSnapshot(target, cached);
      console.log('Restored the newer successful public activity snapshot.');
    }
  } catch {
    // Missing or malformed cache must never replace a checked-in snapshot.
    console.log('Activity cache unavailable; using the committed snapshot.');
  }
}

async function update() {
  const [days, commits, owned] = await Promise.all([
    publicCalendar(),
    publicCommitCount(),
    ownedRepositories(),
  ]);
  const repositories = await rankedRepositories(owned.repos);
  const snapshot = {
    username,
    profileUrl,
    checkedAt: new Date().toISOString(),
    period: { from, to: today },
    contributions: days.reduce((sum, day) => sum + day.count, 0),
    commits,
    publicRepositories: owned.count,
    latestActivity: days.findLast((day) => day.count > 0)?.date || null,
    days,
    repositories,
    source:
      'Public GitHub profile calendar (publicly displayed counts) and public REST API. Commit search: public default branches by author-date; rankings: owned public default branches by API since/until; updatedAt: last push.',
    unavailableReason: null,
  };
  await writeSnapshot(target, snapshot);
  if (cache) {
    await mkdir(dirname(cache), { recursive: true });
    await writeSnapshot(cache, snapshot);
  }
  console.log(
    'Activity snapshot: ' +
      snapshot.contributions +
      ' profile contributions, ' +
      commits +
      ' public commits, ' +
      owned.count +
      ' public repositories; ' +
      days.length +
      ' days.',
  );
}

try {
  await restoreCache();
  await update();
} catch (error) {
  // Do not replace a prior snapshot or expose API payloads/credentials.
  console.error(
    'Activity refresh failed; retained the previous snapshot. ' +
      (error instanceof Error ? error.message : 'Unknown error.'),
  );
  process.exitCode = 1;
}
