/* Personal interactions go here. Loaded once, after Source, with defer. */
(() => {
    'use strict';

    // Mobile menu: assets/js/main.js toggles .is-open, this keeps assistive tech and the keyboard in sync.
    const navigation = document.querySelector('.gh-navigation');
    const burger = navigation?.querySelector('.gh-burger');

    if (burger) {
        const behindMenu = document.querySelectorAll('.skychopath-skip-link, #main-content, .gh-footer');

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

    // Images that open the lightbox on click also open it from the keyboard.
    document.querySelectorAll('.kg-image-card > .kg-image[width][height], .kg-gallery-image > img, .gh-feature-image').forEach((image) => {
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
        image.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            image.click();
        });
    });

    // Wide code and tables scroll sideways, so they need to be reachable without a pointer.
    document.querySelectorAll('.gh-content pre, .gh-content .gh-table').forEach((element) => {
        if (element.scrollWidth > element.clientWidth) element.tabIndex = 0;
    });
})();
