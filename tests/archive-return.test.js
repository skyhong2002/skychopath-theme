import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../assets/custom/skyhong.js', import.meta.url), 'utf8');
const origin = 'https://skyhong.tw';

// Model Source's first page, followed by one append from the existing pager.
function archive(state, type = 'navigate', top = 1767, persisted = false, earlyInput = false, hash = '') {
    let append, frame;
    const history = { state, replaceState(next) { this.state = next; } };
    const card = (pathname, y) => ({
        origin, pathname, target: '',
        closest(selector) { return selector === '.gh-card-link' ? this : null; },
        hasAttribute(name) { return name === 'data-public-post'; },
        getBoundingClientRect() { return { top: y, height: 160 }; },
        focus() { this.focused = true; },
    });
    const first = card('/first/', 100);
    const older = card('/older/', top);
    const links = [first];
    let clicked;
    const feed = {
        querySelectorAll: selector => links.filter(item => !selector.includes('[data-public-post]') || item.hasAttribute('data-public-post')),
        addEventListener(type, fn) { if (type === 'click') clicked = fn; },
    };
    const window = Object.assign(new EventTarget(), {
        scrolls: [],
        scrollBy(x, y) { this.scrolls.push(y); },
        innerHeight: 844,
    });
    const footer = { calls: 0, scrollIntoView() { this.calls++; } };
    let hasNext = true;
    const document = {
        querySelector: selector => ({
            '.tag-template .gh-feed': feed, '.gh-footer': footer,
            'link[rel=next]': hasNext ? {} : null,
        })[selector],
        querySelectorAll: () => [],
        body: {}, activeElement: null,
    };
    document.activeElement = hash === '#main-content' ? { id: 'main-content' } : document.body;
    runInNewContext(script, {
        document, window, history, location: { origin, hash },
        performance: { getEntriesByType: () => [{ type }] },
        requestAnimationFrame(callback) { frame = callback; return 1; },
        cancelAnimationFrame() { frame = null; },
        MutationObserver: class {
            constructor(callback) { append = callback; }
            observe() {}
            disconnect() { append = null; }
        },
    });
    if (earlyInput) window.dispatchEvent(new Event('wheel'));
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
    function click(link, init = {}) {
        clicked?.({ target: link, button: 0, detail: 1, ...init });
    }
    return {
        history, window, first, older, click, footer,
        ready() { frame?.(); frame = null; },
        load(link = older, more = false) {
            this.ready();
            hasNext = more;
            links.push(link);
            append?.();
        },
    };
}

function follow(top) {
    const view = archive({ unrelated: 1 }, 'navigate', top);
    view.load();
    view.click(view.older);
    return view.history.state;
}

for (const [before, after] of [[187, 1767], [197, 1267]]) {
    test(`Back restores the appended article from ${after}px to ${before}px once`, () => {
        const view = archive(follow(before), 'back_forward', after);
        expect(view.window.scrolls).toEqual([]);
        view.load();
        view.load();
        expect(view.window.scrolls).toEqual([after - before]);
        expect(view.history.state).toEqual({ unrelated: 1 });
    });
}

test('first-page and modified clicks leave history alone', () => {
    const view = archive(null);
    view.load();
    view.click(view.first);
    view.click(view.older, { metaKey: true });
    view.click(view.older, { ctrlKey: true });
    expect(view.history.state).toBeNull();
});

test('reload and intervening input leave the reader in control', () => {
    const reload = archive(follow(187), 'reload');
    reload.load();
    expect(reload.window.scrolls).toEqual([]);
    for (const type of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'pagehide']) {
        const view = archive(follow(187), 'back_forward');
        view.window.dispatchEvent(new Event(type));
        view.load();
        expect(view.window.scrolls).toEqual([]);
    }
});

test('a keyboard return restores focus, while a cached page keeps its native position', () => {
    const first = archive(null, 'navigate', 80);
    first.load();
    first.click(first.older, { detail: 0 });
    const back = archive(first.history.state, 'back_forward');
    back.load();
    expect(back.older.focused).toBe(true);
    const cached = archive(first.history.state, 'back_forward', 80, true);
    cached.load();
    expect(cached.window.scrolls).toEqual([]);
});

test('missing posts, locked cards and late reader input never redirect the viewport', () => {
    const missing = archive(follow(187), 'back_forward');
    missing.older.pathname = '/different/';
    missing.load();
    expect(missing.window.scrolls).toEqual([]);
    const locked = archive(null);
    locked.load();
    locked.older.hasAttribute = () => false;
    locked.click(locked.older);
    expect(locked.history.state).toBeNull();
    const manual = archive(follow(187), 'back_forward');
    manual.ready();
    manual.window.dispatchEvent(new Event('wheel'));
    manual.load();
    expect(manual.window.scrolls).toEqual([]);
});

test('only positively identified public cards can be saved or restored', () => {
    expect(readFileSync(new URL('../partials/post-card.hbs', import.meta.url), 'utf8'))
        .toContain('{{#has visibility="public"}} data-public-post{{/has}}');
    const back = archive(follow(187), 'back_forward');
    back.older.hasAttribute = () => false;
    back.load();
    expect(back.window.scrolls).toEqual([]);
});

test('scrolling before pageshow cancels a pending return', () => {
    const early = archive(follow(187), 'back_forward', 1767, false, true);
    early.load();
    expect(early.window.scrolls).toEqual([]);
});

test('Back brings the pager into range only up to the previously read card', () => {
    const first = archive(null, 'navigate', 187);
    first.load({ ...first.older, pathname: '/second-page/' }, true);
    first.load();
    first.click(first.older);
    const back = archive(first.history.state, 'back_forward');
    back.ready();
    // The footer can start below the viewport and fall out again after each append.
    expect(back.footer.calls).toBe(1);
    back.load({ ...back.older, pathname: '/second-page/' }, true);
    expect(back.footer.calls).toBe(2);
    back.load(back.older, true);
    expect(back.footer.calls).toBe(2);
    expect(back.window.scrolls).toEqual([1580]);

    const removed = archive(follow(187), 'back_forward');
    removed.load({ ...removed.older, pathname: '/different/' }, true);
    expect(removed.footer.calls).toBe(1);
    expect(removed.window.scrolls).toEqual([]);
    const manual = archive(first.history.state, 'back_forward');
    manual.ready();
    manual.window.dispatchEvent(new Event('touchstart'));
    manual.load({ ...manual.older, pathname: '/second-page/' }, true);
    expect(manual.footer.calls).toBe(1);
});

test('a keyboard return from the skip link restores the card without hijacking other anchors', () => {
    const first = archive(null, 'navigate', 187, false, false, '#main-content');
    first.load();
    first.click(first.older, { detail: 0 });
    const back = archive(first.history.state, 'back_forward', 1767, false, false, '#main-content');
    back.load();
    expect(back.older.focused).toBe(true);
    expect(back.window.scrolls).toEqual([1580]);
    const anchor = archive(first.history.state, 'back_forward', 1767, false, false, '#section');
    anchor.load();
    expect(anchor.window.scrolls).toEqual([]);
});

test('a card at the end of a page needs enough following content for its offset', () => {
    const first = archive(null, 'navigate', 187);
    const last = { ...first.older, pathname: '/next-page/' };
    first.load(first.older, true);
    first.load(last);
    first.click(first.older);
    const back = archive(first.history.state, 'back_forward');
    let top = 800, room = 150;
    back.older.getBoundingClientRect = () => ({ top, height: 160 });
    back.window.scrollBy = (_, y) => { top -= Math.min(y, room); };
    back.load(back.older, true);
    expect(top).toBeGreaterThan(187);
    room = 1500;
    back.load(last);
    expect(top).toBe(187);
});

test('an abandoned navigation cannot restore a stale card on a later Back', () => {
    const view = archive({ unrelated: 1 });
    view.load();
    view.click(view.older);
    expect(view.history.state.skychopathReturn.path).toBe('/older/');
    // No pagehide or pageshow if the browser cancels the first navigation.
    view.click(view.first);
    expect(view.history.state).toEqual({ unrelated: 1 });
    const back = archive(view.history.state, 'back_forward');
    back.load();
    expect(back.window.scrolls).toEqual([]);
});
