import { useMounted } from '@dimensiondev/hooks/useMounted';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import DOMPurifyFactory, { type DOMPurify, type WindowLike } from 'dompurify';

import { logger } from '#/libs/Logger.js';

// Beyond DOMPurify's default profile: <style> enables CSS-based tricks (e.g.
// exfiltration via background-image, UI redress); <form> and its controls enable
// phishing via a fake login/submit form embedded in third-party article content.
const FORBID_TAGS = ['style', 'form', 'input', 'button', 'select', 'option', 'textarea', 'label', 'fieldset'];

// Matters / Paragraph articles ship YouTube (and privacy-enhanced) players as
// <iframe>. DOMPurify strips iframe unless we add it back, so keep a tight
// host allowlist instead of opening every origin.
const ALLOWED_ARTICLE_EMBED_HOSTS = new Set(['youtube.com', 'youtube-nocookie.com']);

const YOUTUBE_EMBED_ALLOW =
    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';

const SANITIZE_OPTIONS = {
    FORBID_TAGS,
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'loading', 'referrerpolicy'],
};

let domPurify: DOMPurify | undefined;

function isAllowedArticleEmbedSrc(src: string | null): boolean {
    if (!src?.startsWith('https://')) return false;

    const parsed = parseUrl(src, { autoFixProtocol: false });
    if (parsed?.protocol !== 'https:') return false;

    const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
    return ALLOWED_ARTICLE_EMBED_HOSTS.has(hostname);
}

function getNodeAttribute(node: Node, name: string): string | null {
    if (!('getAttribute' in node) || typeof node.getAttribute !== 'function') return null;
    const value = node.getAttribute(name);
    return typeof value === 'string' ? value : null;
}

function setNodeAttribute(node: Node, name: string, value: string) {
    if (!('setAttribute' in node) || typeof node.setAttribute !== 'function') return;
    node.setAttribute(name, value);
}

// YouTube embeds get Error 153 when the iframe sends no Referer. Prefer the
// browser default on https; `origin` still works on http://localhost
// (strict-origin would not). Twitter/X media keeps no-referrer on its own
// elements (HlsPlayer, MediaViewer*), not via the document meta.
function resolveYouTubeEmbedReferrerPolicy() {
    return typeof location !== 'undefined' && location.protocol === 'https:'
        ? 'strict-origin-when-cross-origin'
        : 'origin';
}

function configureAllowedEmbedIframe(node: Node) {
    setNodeAttribute(node, 'referrerpolicy', resolveYouTubeEmbedReferrerPolicy());
    if (!getNodeAttribute(node, 'allow')) {
        setNodeAttribute(node, 'allow', YOUTUBE_EMBED_ALLOW);
    }
}

function createDomPurify(windowLike?: WindowLike): DOMPurify {
    const instance = windowLike ? DOMPurifyFactory(windowLike) : DOMPurifyFactory;
    // Isolated-iframe Element is a different realm than this module's Element.
    instance.addHook('uponSanitizeElement', (node, data) => {
        if (data.tagName !== 'iframe') return;
        if (isAllowedArticleEmbedSrc(getNodeAttribute(node, 'src'))) return;
        node.parentNode?.removeChild(node);
    });
    instance.addHook('afterSanitizeAttributes', (node) => {
        if (node.nodeName !== 'IFRAME') return;
        if (!isAllowedArticleEmbedSrc(getNodeAttribute(node, 'src'))) return;
        configureAllowedEmbedIframe(node);
    });
    return instance;
}

/** core-js polyfills in /js/polyfills/base.js break DOMPurify on the main document. */
function getDomPurify(): DOMPurify {
    if (domPurify) return domPurify;

    if (typeof document !== 'undefined') {
        const iframe = document.createElement('iframe');
        iframe.hidden = true;
        iframe.setAttribute('aria-hidden', 'true');
        iframe.setAttribute('tabindex', '-1');
        // Kept in the DOM forever by design: removing it would tear down the isolated
        // contentWindow this DOMPurify instance is bound to, reintroducing the polyfill conflict.
        (document.body ?? document.documentElement).appendChild(iframe);

        const isolatedWindow = iframe.contentWindow;
        if (isolatedWindow) {
            domPurify = createDomPurify(isolatedWindow as unknown as WindowLike);
            return domPurify;
        }
    }

    domPurify = createDomPurify();
    return domPurify;
}

export function sanitizeHtml(html: string) {
    return getDomPurify().sanitize(html, SANITIZE_OPTIONS);
}

export function SanitizerDiv(props: React.HTMLProps<HTMLDivElement>) {
    const mounted = useMounted();
    if (!props.dangerouslySetInnerHTML) {
        return <div {...props} />;
    }

    // DOMPurify needs an isolated browser Window in this app. Keep the server
    // markup deterministic and empty, then insert the sanitized excerpt after
    // hydration. The article shell, title and actions still render on the
    // server; third-party HTML is never emitted unsanitized.
    if (!mounted) {
        const { dangerouslySetInnerHTML: _, ...rest } = props;
        return <div {...rest} />;
    }

    const html = props.dangerouslySetInnerHTML.__html;
    if (typeof html !== 'string' || html === '') {
        return <div {...props} />;
    }

    // DOMPurify can throw on malformed/clobbered markup; fail safe instead of crashing render.
    try {
        const sanitized = sanitizeHtml(html);

        return (
            <div
                {...props}
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: sanitized }}
            />
        );
    } catch (error) {
        logger.error(`Failed to sanitize HTML, ${error}`);

        const { dangerouslySetInnerHTML: _, ...rest } = props;
        return <div {...rest} />;
    }
}
