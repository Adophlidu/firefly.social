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

const StatusBar = memo(function StatusBar() {
    return (
        <>
            <span className="justify-self-start text-[15px] font-semibold tabular-nums leading-none text-main">
                9:41
            </span>
            <span className="h-[22px] w-[90px] rounded-full bg-black" />
            <span className="flex items-center justify-end gap-[5px] text-main">
                <svg viewBox="0 0 17 12" className="h-3 w-[17px]" aria-hidden>
                    <rect x="0" y="7.5" width="3" height="4.5" rx="0.6" fill="currentColor" />
                    <rect x="4.5" y="5" width="3" height="7" rx="0.6" fill="currentColor" />
                    <rect x="9" y="2.5" width="3" height="9.5" rx="0.6" fill="currentColor" />
                    <rect x="13.5" y="0" width="3" height="12" rx="0.6" fill="currentColor" />
                </svg>
                <svg viewBox="0 0 16 12" className="h-3 w-4" aria-hidden>
                    <path
                        fill="currentColor"
                        d="M8 2.6c2.2 0 4.2.8 5.8 2.2l-1.3 1.3A6.6 6.6 0 0 0 8 4.6c-1.6 0-3.1.6-4.3 1.5L2.4 4.8A8.9 8.9 0 0 1 8 2.6Zm0 3.3c1.3 0 2.5.5 3.4 1.3L10 8.5A3.3 3.3 0 0 0 8 7.7c-.8 0-1.5.3-2 .8L4.6 7.2A5.1 5.1 0 0 1 8 5.9Zm0 3.3c.5 0 1 .2 1.3.5L8 11.2 6.7 9.7c.4-.3.8-.5 1.3-.5Z"
                    />
                </svg>
                <svg viewBox="0 0 25 12" className="h-3 w-[25px]" aria-hidden>
                    <rect x="0.5" y="0.5" width="21" height="11" rx="2.5" stroke="currentColor" fill="none" />
                    <rect x="2" y="2" width="16" height="8" rx="1.2" fill="currentColor" />
                    <rect x="22.5" y="3.5" width="2" height="5" rx="0.8" fill="currentColor" />
                </svg>
            </span>
        </>
    );
});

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
                      <div className={classNames('box-border min-h-full min-w-0 w-full p-4', className)}>
                          {children}
                      </div>,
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

    return (
        <div data-preview-surface>
            <div data-preview-status aria-hidden="true">
                <StatusBar />
            </div>
            <div data-preview-screen>
                {mobile ? (
                    <IframePreview className={className}>{children}</IframePreview>
                ) : (
                    <div className={className}>{children}</div>
                )}
            </div>
            <div data-preview-home aria-hidden="true">
                <span data-preview-home-bar />
            </div>
        </div>
    );
});
