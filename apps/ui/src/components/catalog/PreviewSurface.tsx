'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { usePreviewMobile } from '#/helpers/previewViewport.js';

interface PreviewSurfaceProps {
    className?: string;
    children: ReactNode;
}

const STYLE_SELECTOR = 'style, link[rel="stylesheet"], link[rel="preload"][as="style"]';

function syncIframeDocument(target: Document) {
    target.documentElement.className = document.documentElement.className;
    // The iframe *is* the mobile viewport — don't nest another preview-mobile frame inside it.
    target.documentElement.classList.remove('preview-mobile');
    target.documentElement.lang = document.documentElement.lang;

    target.body.className = document.body.className;
    target.body.classList.remove('flex', 'h-dvh', 'flex-col', 'overflow-hidden');
    target.body.style.margin = '0';
    target.body.style.minHeight = '100%';
    target.body.style.overflow = 'auto';
    target.body.style.backgroundColor = 'rgb(var(--color-bottom))';
    target.body.style.color = 'rgb(var(--color-main))';
    target.documentElement.style.colorScheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';

    const sourceNodes = Array.from(document.head.querySelectorAll(STYLE_SELECTOR));
    const currentNodes = Array.from(target.head.querySelectorAll(STYLE_SELECTOR));
    const alreadySynced =
        currentNodes.length === sourceNodes.length &&
        currentNodes.every((node, index) => node.outerHTML === sourceNodes[index]?.outerHTML);
    if (!alreadySynced) {
        for (const node of currentNodes) node.remove();

        for (const node of sourceNodes) {
            target.head.appendChild(node.cloneNode(true));
        }
    }

    try {
        if (document.adoptedStyleSheets.length > 0) {
            target.adoptedStyleSheets = [...document.adoptedStyleSheets];
        }
    } catch {
        // adoptedStyleSheets is read-only in some browsers; link/style tags above still apply.
    }
}

const IframePreview = memo(function IframePreview({ className, children }: PreviewSurfaceProps) {
    const [iframe, setIframe] = useState<HTMLIFrameElement | null>(null);
    const targetDoc = iframe?.contentDocument ?? null;

    useLayoutEffect(() => {
        if (!targetDoc) return;
        syncIframeDocument(targetDoc);

        const observer = new MutationObserver(() => syncIframeDocument(targetDoc));
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        observer.observe(document.head, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [targetDoc]);

    return (
        <>
            <iframe
                ref={setIframe}
                title="Mobile preview"
                className="block size-full border-0"
                onLoad={(event) => setIframe(event.currentTarget)}
            />
            {targetDoc
                ? createPortal(
                      <div className={classNames('min-h-full min-w-0', className)}>{children}</div>,
                      targetDoc.body,
                  )
                : null}
        </>
    );
});

/**
 * Live-example wrapper. When the catalog is in mobile preview, this becomes a
 * phone-sized iframe so Tailwind `sm:`/`md:`/`lg:` media queries (and the demo
 * layout) match a real device, without shrinking the catalog chrome.
 */
export const PreviewSurface = memo(function PreviewSurface({ className, children }: PreviewSurfaceProps) {
    const mobile = usePreviewMobile();

    if (mobile) {
        return (
            <div data-preview-surface>
                <IframePreview className={className}>{children}</IframePreview>
            </div>
        );
    }

    return (
        <div data-preview-surface className={className}>
            {children}
        </div>
    );
});
