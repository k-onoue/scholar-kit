import { goatcounter as site, url as production } from '$content/generated/settings.json';

// Use GoatCounter's browser /count endpoint. Never forward location.search,
// fragments, a full referring URL, or a destination link to the counter.
function count(path: string, title: string, event: boolean, referrer = '') {
    if (!production || !/^[a-z0-9][a-z0-9-]{0,49}$/.test(site) ||
        location.origin !== production || window.top !== window.self) return;
    try {
        if (localStorage.getItem('skipgc') === 't') return;
    } catch {
        // Storage is optional.
    }
    const query = new URLSearchParams({ p: path, t: title, rnd: Math.random().toString(36).slice(2) });
    if (event) {
        query.set('e', 'true');
        query.set('ns', 'true'); // Count repeated clicks independently of page visits.
    } else if (/^https?:\/\//i.test(referrer)) {
        const source = new URL(referrer);
        if (source.origin !== location.origin) query.set('r', source.origin);
    }
    if (navigator.webdriver) query.set('b', '153');
    void fetch(`https://${site}.goatcounter.com/count?${query}`, {
        mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
        keepalive: true, cache: 'no-store',
    }).catch(() => {}); // A blocked counter must never affect navigation.
}

let pending: (() => void) | undefined;

export function pageVisit(path: string, previous?: string) {
    if (pending && path !== previous) document.removeEventListener('visibilitychange', pending);
    if (path === previous || !/^\/(?:blog\/[a-z0-9_-]+\/)?$/.test(path)) return;
    const visible = () => {
        if (document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', visible);
        pending = undefined;
        if (location.pathname === path) count(path, document.title, false, previous ? '' : document.referrer);
    };
    if (document.visibilityState === 'visible') visible();
    else {
        pending = visible;
        document.addEventListener('visibilitychange', visible);
    }
}

export function linkClick(event: MouseEvent) {
    if (event.type === 'auxclick' ? event.button !== 1 : event.button !== 0) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-gc]') : null;
    const name = link?.dataset.gc;
    if (link && name) count(name, link.getAttribute('aria-label') || link.textContent?.trim() || name, true);
}
