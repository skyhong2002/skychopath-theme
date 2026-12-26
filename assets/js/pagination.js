function pagination(isInfinite = true, done, isMasonry = false) {
    const feedElement = document.querySelector('.gh-feed');
    if (!feedElement) return;

    let loading = false;
    const target = document.querySelector('.gh-footer');
    const buttonElement = document.querySelector('.gh-loadmore');
    const statusElement = document.querySelector('.skychopath-load-more-status');
    const moreElement = statusElement?.parentElement;
    const buttonLabel = buttonElement?.textContent;
    let failed = false;

    // The server-rendered link stays as the no-JavaScript fallback and becomes the retry button
    const setState = function (state) {
        if (!moreElement) return;
        moreElement.dataset.state = state;
        statusElement.textContent = moreElement.dataset[state] || '';
        buttonElement.textContent = state === 'error' ? moreElement.dataset.retry : buttonLabel;
    };

    if (!document.querySelector('link[rel=next]')) {
        (moreElement || buttonElement)?.remove();
    }

    const loadNextPage = async function () {
        const nextElement = document.querySelector('link[rel=next]');
        if (!nextElement) return;

        setState('loading');

        try {
            const res = await fetch(nextElement.href);
            if (!res.ok) throw new Error(`Loading more posts failed: ${res.status}`);
            const html = await res.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            const postElements = doc.querySelectorAll('.gh-feed:not(.gh-featured):not(.gh-related) > *');
            // A maintenance or proxy page can answer 200 without being the next page of posts
            if (!doc.querySelector('.gh-feed .gh-card')) throw new Error('Loading more posts failed: no posts in the response');
            const fragment = document.createDocumentFragment();
            const elems = [];

            postElements.forEach(function (post) {
                var clonedItem = document.importNode(post, true);

                if (isMasonry) {
                    clonedItem.style.visibility = 'hidden';
                }

                fragment.appendChild(clonedItem);
                elems.push(clonedItem);
            });

            // The link is about to be hidden or removed, so hand its focus to the first post that was added
            const hadFocus = buttonElement && document.activeElement === buttonElement;
            feedElement.appendChild(fragment);
            if (hadFocus) elems[0].querySelector('a')?.focus();

            if (done) {
                done(elems, loadNextWithCheck);
            }

            const resNextElement = doc.querySelector('link[rel=next]');
            if (resNextElement && resNextElement.href) {
                nextElement.href = resNextElement.href;
                if (buttonElement) buttonElement.href = resNextElement.href;
            } else {
                nextElement.remove();
                (moreElement || buttonElement)?.remove();
            }

            failed = false;
            setState('idle');
        } catch (e) {
            // Keep the next link so the reader can retry instead of silently losing older posts
            failed = true;
            setState('error');
        }
    };

    const loadNextWithCheck = async function () {
        if (target.getBoundingClientRect().top <= window.innerHeight && document.querySelector('link[rel=next]')) {
            await loadNextPage();
        }
    }

    const callback = async function (entries) {
        if (loading || failed) return;

        loading = true;

        if (entries[0].isIntersecting) {
            // keep loading next page until target is out of the viewport or we've loaded the last page
            if (!isMasonry) {
                while (!failed && target.getBoundingClientRect().top <= window.innerHeight && document.querySelector('link[rel=next]')) {
                    await loadNextPage();
                }
            } else {
                await loadNextPage();
            }
        }

        loading = false;

        if (!document.querySelector('link[rel=next]')) {
            observer.disconnect();
        }
    };

    const observer = new IntersectionObserver(callback);

    if (buttonElement) {
        buttonElement.addEventListener('click', async function (e) {
            // Leave open-in-new-tab clicks alone
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            if (loading) return;
            loading = true;
            // Safari does not focus links on click, and loadNextPage() moves focus from the link to the new posts
            buttonElement.focus();
            await loadNextPage();
            loading = false;
        });
    }

    if (isInfinite) {
        observer.observe(target);
    }
}
