function dropdown() {
    const mediaQuery = window.matchMedia('(max-width: 767px)');

    const head = document.querySelector('.gh-navigation');
    const menu = head.querySelector('.gh-navigation-menu');
    const nav = menu?.querySelector('.nav');
    if (!nav) return;

    const logo = document.querySelector('.gh-navigation-logo');
    // Set before the markup is saved, because every resize restores it
    document.querySelectorAll('.nav .nav-current > a').forEach(function (link) {
        link.setAttribute('aria-current', 'page');
    });
    const navHTML = nav.innerHTML;

    if (mediaQuery.matches) {
        const items = nav.querySelectorAll('li');
        items.forEach(function (item, index) {
            item.style.transitionDelay = `${0.03 * (index + 1)}s`;
        });
    }

    const makeDropdown = function () {
        if (mediaQuery.matches) return;
        const submenuItems = [];

        while ((nav.offsetWidth + 64) > menu.offsetWidth) {
            if (nav.lastElementChild) {
                submenuItems.unshift(nav.lastElementChild);
                nav.lastElementChild.remove();
            } else {
                break;
            }
        }

        if (!submenuItems.length) {
            head.classList.add('is-dropdown-loaded');
            return;
        }

        const toggle = document.createElement('button');
        toggle.setAttribute('class', 'gh-more-toggle gh-icon-button');
        toggle.setAttribute('type', 'button');
        toggle.setAttribute('aria-label', menu.dataset.moreLabel || 'More');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor"><path d="M21.333 16c0-1.473 1.194-2.667 2.667-2.667v0c1.473 0 2.667 1.194 2.667 2.667v0c0 1.473-1.194 2.667-2.667 2.667v0c-1.473 0-2.667-1.194-2.667-2.667v0zM13.333 16c0-1.473 1.194-2.667 2.667-2.667v0c1.473 0 2.667 1.194 2.667 2.667v0c0 1.473-1.194 2.667-2.667 2.667v0c-1.473 0-2.667-1.194-2.667-2.667v0zM5.333 16c0-1.473 1.194-2.667 2.667-2.667v0c1.473 0 2.667 1.194 2.667 2.667v0c0 1.473-1.194 2.667-2.667 2.667v0c-1.473 0-2.667-1.194-2.667-2.667v0z"></path></svg>';

        const wrapper = document.createElement('ul');
        wrapper.setAttribute('class', 'gh-dropdown');

        if (submenuItems.length >= 10) {
            head.classList.add('is-dropdown-mega');
            wrapper.style.gridTemplateRows = `repeat(${Math.ceil(submenuItems.length / 2)}, 1fr)`;
        } else {
            head.classList.remove('is-dropdown-mega');
        }

        submenuItems.forEach(function (child) {
            wrapper.appendChild(child);
        });

        // Links cannot live inside a button, so both sit in their own list item
        const item = document.createElement('li');
        item.setAttribute('class', 'gh-more-item');
        item.append(toggle, wrapper);
        nav.appendChild(item);

        const toggleRect = toggle.getBoundingClientRect();
        const documentCenter = window.innerWidth / 2;

        if (toggleRect.left < documentCenter) {
            wrapper.classList.add('is-left');
        }

        head.classList.add('is-dropdown-loaded');

    }

    // Registered once: the toggle is rebuilt on every resize
    const setOpen = function (open) {
        head.classList.toggle('is-dropdown-open', open);
        nav.querySelector('.gh-more-toggle')?.setAttribute('aria-expanded', open);
    };

    window.addEventListener('click', function (e) {
        const onToggle = nav.querySelector('.gh-more-toggle')?.contains(e.target);
        setOpen(Boolean(onToggle) && !head.classList.contains('is-dropdown-open'));
    });

    head.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && head.classList.contains('is-dropdown-open')) {
            setOpen(false);
            nav.querySelector('.gh-more-toggle')?.focus();
        }
    });

    head.addEventListener('focusout', function (e) {
        const item = nav.querySelector('.gh-more-item');
        if (item?.contains(e.target) && e.relatedTarget && !item.contains(e.relatedTarget)) setOpen(false);
    });

    imagesLoaded(logo, function () {
        makeDropdown();
    });

    window.addEventListener('load', function () {
        if (!logo) {
            makeDropdown();
        }
    });

    window.addEventListener('resize', function () {
        setTimeout(() => {
            nav.innerHTML = navHTML;
            head.classList.remove('is-dropdown-open');
            makeDropdown();
        }, 1);
    });
}
