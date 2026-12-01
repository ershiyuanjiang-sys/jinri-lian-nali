const checkInterval = 30_000;
const validRelease = /^\d+-[a-f0-9]{12}$/;

function startSiteUpdates() {
  const installed = document.querySelector('meta[name="site-release"]')?.content;
  if (!installed) return;

  const root = new URL(document.querySelector('meta[name="site-root"]').content, location.origin);
  const manifest = new URL('version.json', root);
  const notice = document.getElementById('site-update-notice');
  const button = document.getElementById('site-update-button');
  const search = document.getElementById('search');
  const date = document.getElementById('training-date');
  const detail = document.getElementById('exercise-detail');
  const generateImage = document.getElementById('generate-image');
  let latest = installed;
  let checking = false;

  if (location.pathname !== root.pathname) {
    history.replaceState(history.state, '', `${root.pathname}${location.search}${location.hash}`);
  }

  function openLatest() {
    const url = new URL(`releases/${latest}/index.html`, root);
    url.search = location.search;
    url.hash = location.hash;
    location.replace(url.href);
  }

  function isBusy() {
    return search.value.trim() || !detail.hidden || date.value !== date.max || generateImage.disabled ||
      document.querySelector('dialog[open]') || [search, date].includes(document.activeElement);
  }

  async function check() {
    if (document.hidden || checking) return;
    checking = true;
    try {
      // Give each polling interval a fresh CDN cache key.
      manifest.searchParams.set('check', String(Math.floor(Date.now() / checkInterval)));
      const response = await fetch(manifest, { cache: 'no-store' });
      if (!response.ok) return;
      const { release } = await response.json();
      if (validRelease.test(release) && Number.parseInt(release, 10) > Number.parseInt(latest, 10)) latest = release;
      if (latest === installed) return;
      if (isBusy()) notice.hidden = false;
      else openLatest();
    } catch {
      // Keep the current page usable and check again when the connection returns.
    } finally {
      checking = false;
    }
  }

  button.addEventListener('click', openLatest);
  window.setInterval(check, checkInterval);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  check();
}

startSiteUpdates();
