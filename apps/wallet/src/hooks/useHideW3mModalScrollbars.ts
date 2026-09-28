import { useEffect } from 'react';

const SCROLLBAR_STYLE = [
    '::-webkit-scrollbar { display: none; }', // Chrome, Safari, Opera
    '* { scrollbar-width: none; }', // Firefox
].join('\n');

/**
 * The w3m modal renders inside nested shadow roots that page CSS (including
 * `.no-scrollbar`) cannot reach, and lit re-renders wipe any <style> node we
 * append into them. Attach one constructed stylesheet to every shadow root
 * under the modal instead — adopted sheets are not DOM children, so they
 * survive re-renders — hiding every scrollbar inside the modal, including the
 * transient one that flashes while it opens (FW-8181).
 */
export function useHideW3mModalScrollbars() {
    useEffect(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(SCROLLBAR_STYLE);

        const observed = new WeakSet<ShadowRoot>();
        const observers: MutationObserver[] = [];

        const ensure = (root: ShadowRoot) => {
            if (!root.adoptedStyleSheets.includes(sheet)) {
                root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
            }
        };

        let scheduled = false;
        const schedule = () => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(() => {
                scheduled = false;
                sync();
            });
        };

        const sync = () => {
            const modal = document.querySelector('w3m-modal, appkit-modal');
            if (!modal?.shadowRoot) return;

            const stack: ShadowRoot[] = [modal.shadowRoot];
            while (stack.length) {
                const root = stack.pop()!;
                ensure(root);
                if (!observed.has(root)) {
                    observed.add(root);
                    // Views mount lazily inside their own shadow roots; subtree
                    // observation does not cross shadow boundaries, so watch
                    // every root to discover new ones as they appear.
                    const observer = new MutationObserver(schedule);
                    observer.observe(root, { childList: true, subtree: true });
                    observers.push(observer);
                }
                for (const el of root.querySelectorAll('*')) {
                    if (el.shadowRoot) stack.push(el.shadowRoot);
                }
            }
        };

        const bodyObserver = new MutationObserver(schedule);
        bodyObserver.observe(document.body, { childList: true });
        sync();

        return () => {
            bodyObserver.disconnect();
            observers.forEach((observer) => observer.disconnect());
        };
    }, []);
}
