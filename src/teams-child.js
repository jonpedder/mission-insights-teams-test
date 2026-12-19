const signOutType = 'mission-insights-test:sign-out';
const portal = 'https://publicsafety.maps.arcgis.com/sharing/rest';
const basePath = new URL('../', import.meta.url).pathname;
const pagePaths = ['index.html', 'approval.html', 'settings.html'].map(name => `${basePath}${name}`);

export function isHostedPage() {
  const params = new URLSearchParams(location.search);
  return window.parent !== window &&
    params.get('arcgis-auth-origin') === location.origin &&
    params.get('arcgis-auth-portal') === portal;
}

export function notifyHostSignOut() {
  if (!isHostedPage()) return false;
  window.parent.postMessage({ type: signOutType }, location.origin);
  return true;
}

if (isHostedPage()) {
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href]');
    if (!anchor) return;
    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin || !pagePaths.includes(url.pathname)) return;
    url.searchParams.set('arcgis-auth-origin', location.origin);
    url.searchParams.set('arcgis-auth-portal', portal);
    anchor.href = url.href;
  }, true);
}
