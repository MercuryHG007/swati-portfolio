/**
 * Requests every URL in the live sitemap once, so the first visitor to each page after a deploy gets a cached response.
 *
 *   node scripts/warm-cache.mjs                                  # https://www.artistswatigarg.com
 *   SITE_URL=https://example.com node scripts/warm-cache.mjs
 *
 * Requests send `Accept: text/html`, so the proxy never answers with the markdown variant. They run no scripts, so
 * analytics records no page views. Exits 1 if any page does not return 200, so a broken page shows up in the run.
 */
const SITE_URL = (process.env.SITE_URL ?? 'https://www.artistswatigarg.com').replace(/\/$/, '');
const CONCURRENCY = 4;
const TIMEOUT_MS = 120_000;
const ATTEMPTS = 2;

// Each sitemap URL is requested on SITE_URL, so the warmed entries are the ones visitors on that host receive.
function toSiteUrl(loc) {
  const { pathname, search } = new URL(loc.replaceAll('&amp;', '&'));
  return `${SITE_URL}${pathname}${search}`;
}

async function fetchSitemapUrls() {
  const res = await fetch(`${SITE_URL}/sitemap.xml`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`sitemap.xml returned HTTP ${res.status}`);
  const xml = await res.text();
  return [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => toSiteUrl(match[1])))];
}

async function warm(url) {
  let result;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const started = Date.now();
    try {
      const res = await fetch(url, {
        headers: { accept: 'text/html' },
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // Read the body so the render finishes and the response is stored in the cache.
      await res.arrayBuffer();
      const cache = res.headers.get('x-vercel-cache') ?? res.headers.get('x-nextjs-cache') ?? 'none';
      result = { url, status: res.status, cache, ms: Date.now() - started };
      break;
    } catch (err) {
      result = { url, status: null, cache: 'error', error: String(err), ms: Date.now() - started };
    }
  }
  return result;
}

async function runPool(items, limit, worker) {
  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const item = items[next++];
        results.push(await worker(item));
      }
    })
  );
  return results;
}

async function main() {
  const urls = await fetchSitemapUrls();
  if (urls.length === 0) throw new Error('sitemap.xml lists no URLs');

  const started = Date.now();
  const results = await runPool(urls, CONCURRENCY, warm);
  const failures = results.filter((result) => result.status !== 200);

  const byCache = {};
  for (const result of results) byCache[result.cache] = (byCache[result.cache] ?? 0) + 1;
  console.log(`Requested ${results.length} URLs on ${SITE_URL} in ${Math.round((Date.now() - started) / 1000)}s.`);
  console.log(`Cache: ${Object.entries(byCache).map(([state, count]) => `${state} ${count}`).join(', ')}`);

  const slowest = [...results].sort((a, b) => b.ms - a.ms).slice(0, 5);
  console.log('Slowest:');
  for (const result of slowest) console.log(`  ${result.ms} ms  ${result.status ?? 'error'}  ${result.url}`);

  for (const failure of failures) {
    console.error(`Not OK: ${failure.status ?? 'error'} ${failure.url}${failure.error ? ` (${failure.error})` : ''}`);
  }
  if (failures.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(`Cache warm-up failed: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
