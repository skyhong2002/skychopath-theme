/* Personal interactions go here. Loaded once, after Source, with defer. */
(() => {
    'use strict';

    // Mobile menu: assets/js/main.js toggles .is-open, this keeps assistive tech and the keyboard in sync.
    const navigation = document.querySelector('.gh-navigation');
    const burger = navigation?.querySelector('.gh-burger');

    if (burger) {
        const behindMenu = document.querySelectorAll('.skychopath-skip-link, .gh-viewport > :not(.gh-navigation)');

        const sync = () => {
            const open = navigation.classList.contains('is-open');
            burger.setAttribute('aria-expanded', open);
            behindMenu.forEach((element) => { element.inert = open; });
        };
        const close = () => {
            navigation.classList.remove('is-open');
            document.documentElement.style.overflowY = null;
            sync();
        };

        burger.addEventListener('click', sync);
        navigation.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape' || !navigation.classList.contains('is-open')) return;
            close();
            burger.focus();
        });
        // Rotating or widening past the mobile layout must not leave the page locked behind the menu.
        window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
            if (event.matches && navigation.classList.contains('is-open')) close();
        });
    }

    // Native Back can clamp the scroll position to the first page before Source appends older posts.
    const archive = document.querySelector('.tag-template .gh-feed');
    if (archive) {
        const initial = new Set(archive.querySelectorAll('.gh-card-link'));
        const save = (state) => {
            try { history.replaceState(state, ''); } catch { /* Leave native navigation available. */ }
        };
        archive.addEventListener('click', (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = event.target.closest('.gh-card-link');
            if (!link || link.target) return;
            if (initial.has(link) || link.origin !== location.origin || !link.hasAttribute('data-public-post')) {
                // A cancelled navigation may have left the previous card on this entry.
                if (history.state?.skychopathReturn) {
                    const { skychopathReturn, ...rest } = history.state;
                    save(rest);
                }
                return;
            }
            const links = [...archive.querySelectorAll('.gh-card-link')];
            const card = {
                path: link.pathname, top: link.getBoundingClientRect().top, keyboard: event.detail === 0,
                index: links.indexOf(link), count: links.length, fromMain: location.hash === '#main-content',
            };
            save({ ...history.state, skychopathReturn: card });
        });

        // Readers may already be scrolling while images delay pageshow.
        const returning = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
        const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pagehide'];
        let cancelled = false, frame, observer;
        const stop = () => {
            cancelled = true;
            if (frame !== undefined) cancelAnimationFrame(frame);
            observer?.disconnect();
            inputs.forEach(type => window.removeEventListener(type, stop, true));
        };
        if (returning) inputs.forEach(type => window.addEventListener(type, stop, { capture: true, passive: true }));

        window.addEventListener('pageshow', (event) => {
            const { skychopathReturn: card, ...rest } = history.state || {};
            if (card) save(rest);
            // Cached pages already have their cards and native scroll position.
            if (!card || !returning || event.persisted || cancelled) return stop();
            if (location.hash && !(card.fromMain && location.hash === '#main-content')) return stop();

            const restore = () => {
                const links = [...archive.querySelectorAll('.gh-card-link')];
                const link = links.find(item => item.pathname === card.path && item.hasAttribute('data-public-post'));
                if (!link) {
                    // Source loads the next page only while the footer intersects the viewport.
                    // Don't keep paging past the original position if the post disappeared.
                    if (links.length > card.index || !document.querySelector('link[rel=next]')) return stop();
                    document.querySelector('.gh-footer')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
                    return;
                }
                const active = document.activeElement;
                if (card.keyboard && (active === document.body || (card.fromMain && active?.id === 'main-content'))) {
                    link.focus({ preventScroll: true });
                }
                const rect = link.getBoundingClientRect();
                const top = card.top + rect.height > 0 && card.top < window.innerHeight ? card.top : 0;
                window.scrollBy(0, rect.top - top);
                // At a page boundary the browser may clamp this scroll until the next append.
                if (links.length < card.count && document.querySelector('link[rel=next]') &&
                    link.getBoundingClientRect().top > top + 1) return;
                stop();
            };
            observer = new MutationObserver(restore);
            // Let the browser finish restoring this history entry before measuring.
            frame = requestAnimationFrame(() => {
                observer.observe(archive, { childList: true });
                restore();
            });
        });
    }

    // Images that open the lightbox on click also open it from the keyboard. Archives have no lightbox.
    const lightbox = document.querySelector('.pswp');
    if (lightbox) document.querySelectorAll('.kg-image-card > .kg-image[width][height], .kg-gallery-image > img, .gh-feature-image').forEach((image) => {
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
        if (!image.alt) image.setAttribute('aria-label', lightbox.dataset.openLabel);
        image.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            image.click();
        });
    });

    // Wide code and tables scroll sideways, so they need to be reachable without a pointer.
    document.querySelectorAll('.gh-content pre, .gh-content .gh-table').forEach((element) => {
        const update = () => {
            const hidden = element.scrollWidth - element.clientWidth;
            element.classList.toggle('skychopath-has-more', hidden - element.scrollLeft > 1);
            if (hidden > 0) element.tabIndex = 0;
            else element.removeAttribute('tabindex');
        };
        element.addEventListener('scroll', update, {passive: true});
        new ResizeObserver(update).observe(element);
    });
})();
