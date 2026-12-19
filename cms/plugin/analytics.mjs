import { parseDocument } from 'yaml';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { atomic, inside, root } from '../sync/source.mjs';

const service = 'website-tools.goatcounter';
const account = /^[a-z0-9][a-z0-9-]{0,49}$/;
const tokenFormat = /^[A-Za-z0-9_+/=.-]{16,256}$/;

// Keep the API key out of process arguments, the vault and the public build.
function keychain(site, value) {
  try {
    const run = (args, input) => execFileSync('/usr/bin/security', args, {
      encoding: 'utf8', input, timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    if (value) {
      const hex = Buffer.from(value).toString('hex');
      run(['-i'], 'add-generic-password -U -s ' + service + ' -a ' + site + ' -X ' + hex + '\n');
    }
    const stored = run(['find-generic-password', '-s', service, '-a', site, '-w']);
    if (value && stored !== value) throw Error();
    return stored;
  } catch (error) {
    if (!value && error.status === 44) return '';
    throw Error('Unable to access the GoatCounter token in the login keychain.');
  }
}

function rows(value) {
  if (value === null) return [];
  if (!Array.isArray(value) || value.some((row) => !Number.isSafeInteger(row?.count) || row.count < 0))
    throw Error('Unexpected GoatCounter response.');
  return value;
}

export async function report(site, token, days, request = fetch) {
  if (!account.test(site) || ![7, 30, 90].includes(days)) throw Error('Check the site code and date range.');
  if (!tokenFormat.test(token)) throw Error('Enter a GoatCounter API token with Read statistics access.');
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const end = new Date();
  end.setHours(23, 59, 59, 0);
  const signal = AbortSignal.timeout(18000);
  async function get(name, filters) {
    const params = new URLSearchParams({ start: start.toISOString(), end: end.toISOString(), ...filters });
    let res;
    try {
      res = await request('https://' + site + '.goatcounter.com/api/v0/stats/' + name + '?' + params, {
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        redirect: 'error', signal,
      });
    } catch {
      throw Error('Could not reach GoatCounter. Check the site code and your connection.');
    }
    if (res.status === 401 || res.status === 403)
      throw Error('Check the API token, Read statistics permission and site access.');
    if (res.status === 429) throw Error('GoatCounter rate limit reached. Try again in a minute.');
    if (!res.ok) throw Error('GoatCounter returned HTTP ' + res.status + '. Check the site code.');
    try { return await res.json(); } catch { throw Error('Expected a GoatCounter statistics response.'); }
  }

  const hits = [];
  const ids = new Set();
  for (;;) {
    const filters = { limit: 100 };
    if (ids.size) filters.exclude_paths = [...ids].join(',');
    const page = await get('hits', filters);
    const entries = rows(page.hits);
    for (const row of entries) {
      if (!Number.isSafeInteger(row.path_id) || ids.has(row.path_id) || typeof row.path !== 'string')
        throw Error('Unexpected GoatCounter path data.');
      ids.add(row.path_id);
      hits.push(row);
    }
    if (!page.more) break;
    if (!entries.length || ids.size >= 1000) throw Error('Too many paths. Try a shorter date range.');
  }

  // Events are included in unfiltered totals. Keep them out of page counts and referrals.
  const pages = hits.filter((row) => !row.event);
  const events = hits.filter((row) => row.event);
  const filters = { limit: 8, include_paths: pages.map((row) => row.path_id).join(',') };
  const stat = async (name) => pages.length
    ? rows((await get(name, filters)).stats).map((r) => [r.name || 'Unknown', r.count])
    : [];
  const [countries, sources] = await Promise.all([stat('locations'), stat('toprefs')]);
  const clicks = (pattern, label) => events.filter((r) => pattern.test(r.path)).map((r) => [label(r), r.count]);
  const software = clicks(/^(package|repository):/, (r) =>
    r.path.slice(r.path.indexOf(':') + 1) + (r.path.startsWith('package:') ? ' · Package' : ' · Repository'));
  const papers = clicks(/^paper:/, (r) => r.title || r.path.slice(6));
  const links = clicks(/^link:/, (r) => r.title || r.path.slice(5));
  const sum = (list) => list.reduce((total, item) => total + item[1], 0);
  return {
    start: start.toISOString(), end: end.toISOString(),
    totals: [pages.reduce((n, r) => n + r.count, 0), sum(papers), sum(software), sum(links)],
    posts: pages.filter((r) => r.path.startsWith('/blog/')).map((r) => [r.title || r.path, r.count]),
    papers, software, links, countries, sources,
  };
}

export async function analytics({ days = 30, site, token }, project = root, store = keychain, request = fetch) {
  const file = inside(project, 'config/site.yaml');
  const config = parseDocument(readFileSync(file, 'utf8'));
  if (config.errors.length || config.warnings.length) throw Error('Check config/site.yaml.');
  const current = config.get('goatcounter');
  if (site == null) site = current;
  if (!site && !token) return { site: '' };
  if (!account.test(site) || (current && site !== current)) throw Error('Check the GoatCounter site code.');
  const secret = token || store(site);
  if (!secret) return { site };
  const data = await report(site, secret, days, request);
  if (token) store(site, token);
  if (!current && token) {
    config.set('goatcounter', site);
    atomic(file, config.toString());
  }
  return { site, data, configured: !current && !!token };
}
