'use client';

import type { Block, BlockType, Document, Inline, ListBlock, ListItemBlock, TableBlock } from '@dimensiondev/markup';
import { createContext, Fragment, memo, type ReactNode, useContext, useMemo } from 'react';

import { type MarkupServices, useMarkupServices } from '#/markupServices.js';

export interface MarkupRendererProps {
    document: Document;
    /** Block types to render. Others are dropped (the article "keep-list"). Default: all. */
    allow?: readonly BlockType[];
    /** Unwrap inline formatting — `strong` / `emphasis` / `strikethrough` / `inlineCode` render as plain text. */
    plain?: boolean;
    className?: string;
}

/** Replace `strong`/`emphasis`/`strikethrough`/`inlineCode` with their text content. */
function flattenFormatting(document: Document): Document {
    const inlines = (nodes: Inline[]): Inline[] =>
        nodes.flatMap((node): Inline[] => {
            switch (node.type) {
                case 'strong':
                case 'emphasis':
                case 'strikethrough':
                    return inlines(node.children);
                case 'inlineCode':
                    return [{ type: 'text', value: node.value }];
                case 'link':
                    return [{ ...node, children: inlines(node.children) }];
                default:
                    return [node];
            }
        });
    const blocks = (nodes: Block[]): Block[] =>
        nodes.map((block): Block => {
            switch (block.type) {
                case 'paragraph':
                case 'heading':
                    return { ...block, children: inlines(block.children) };
                case 'blockquote':
                case 'listItem':
                    return { ...block, children: blocks(block.children) };
                case 'list':
                    return { ...block, items: block.items.map((i) => ({ ...i, children: blocks(i.children) })) };
                default:
                    return block;
            }
        });
    return { blocks: blocks(document.blocks) };
}

const ALL_BLOCKS: readonly BlockType[] = [
    'paragraph',
    'heading',
    'list',
    'listItem',
    'blockquote',
    'table',
    'code',
    'image',
    'thematicBreak',
];

/** Set by MarkupRenderer when `services.onImageActivate` is present. */
const ImageActivateContext = createContext<((src: string) => void) | undefined>(undefined);

function MarkupImage({ src, alt, services }: { src: string; alt: string | null; services: MarkupServices }): ReactNode {
    const activate = useContext(ImageActivateContext);
    const resolved = services.resolveImageSrc ? services.resolveImageSrc(src) : src;
    if (!resolved) return null;
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resolved}
            alt={alt ?? ''}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={activate ? 'cursor-pointer' : undefined}
            onClick={
                activate
                    ? (event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          activate(resolved);
                      }
                    : undefined
            }
        />
    );
}

function collectImageSrcs(document: Document, resolve: MarkupServices['resolveImageSrc']): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    const push = (src: string) => {
        const resolved = resolve ? resolve(src) : src;
        if (resolved && !seen.has(resolved)) {
            seen.add(resolved);
            out.push(resolved);
        }
    };
    const walkInlines = (inlines: Inline[]) => {
        for (const inline of inlines) {
            if (inline.type === 'image') push(inline.src);
            else if ('children' in inline && Array.isArray(inline.children)) walkInlines(inline.children as Inline[]);
        }
    };
    const walkBlocks = (blocks: Block[]) => {
        for (const block of blocks) {
            switch (block.type) {
                case 'image':
                    push(block.src);
                    break;
                case 'paragraph':
                case 'heading':
                    walkInlines(block.children);
                    break;
                case 'blockquote':
                case 'listItem':
                    walkBlocks(block.children);
                    break;
                case 'list':
                    block.items.forEach((item) => walkBlocks(item.children));
                    break;
                case 'table':
                    block.header.forEach((cell) => walkInlines(cell.children));
                    block.rows.forEach((row) => row.forEach((cell) => walkInlines(cell.children)));
                    break;
                default:
                    break;
            }
        }
    };
    walkBlocks(document.blocks);
    return out;
}

function renderInline(inline: Inline, key: number, services: MarkupServices): ReactNode {
    switch (inline.type) {
        case 'text':
            return <Fragment key={key}>{inline.value}</Fragment>;
        case 'break':
            return <br key={key} />;
        case 'emphasis':
            return <em key={key}>{inline.children.map((c, i) => renderInline(c, i, services))}</em>;
        case 'strong':
            return <strong key={key}>{inline.children.map((c, i) => renderInline(c, i, services))}</strong>;
        case 'strikethrough':
            return <del key={key}>{inline.children.map((c, i) => renderInline(c, i, services))}</del>;
        case 'inlineCode':
            return <code key={key}>{inline.value}</code>;
        case 'link':
            return (
                <services.LinkComponent key={key} href={inline.href} title={inline.title}>
                    {inline.children.map((c, i) => renderInline(c, i, services))}
                </services.LinkComponent>
            );
        case 'image':
            return <MarkupImage key={key} src={inline.src} alt={inline.alt} services={services} />;
        case 'mention':
            return (
                <Fragment key={key}>
                    {services.renderMention?.(inline) ?? <span className="text-highlight">{inline.raw}</span>}
                </Fragment>
            );
        case 'cashtag':
            return (
                <Fragment key={key}>
                    {services.renderCashtag?.(inline) ?? <span className="text-highlight">{inline.raw}</span>}
                </Fragment>
            );
        case 'hashtag':
            return (
                <Fragment key={key}>
                    {services.renderHashtag?.(inline) ?? <span className="text-highlight">{inline.raw}</span>}
                </Fragment>
            );
        case 'channel':
            return (
                <Fragment key={key}>
                    {services.renderChannel?.(inline) ?? <span className="text-highlight">{inline.raw}</span>}
                </Fragment>
            );
        case 'address':
            return (
                <Fragment key={key}>
                    {services.renderAddress?.(inline) ?? <span className="text-highlight">{inline.raw}</span>}
                </Fragment>
            );
        case 'tokenRef':
            return (
                <Fragment key={key}>
                    {services.renderTokenRef?.(inline) ?? <span className="text-highlight">{inline.raw}</span>}
                </Fragment>
            );
        case 'url': {
            if (services.renderUrl) return <Fragment key={key}>{services.renderUrl(inline)}</Fragment>;
            const href = services.resolveUrl?.(inline) ?? inline.href;
            return (
                <services.LinkComponent key={key} href={href} className="text-highlight hover:underline">
                    {inline.raw}
                </services.LinkComponent>
            );
        }
        case 'email':
            return (
                <services.LinkComponent
                    key={key}
                    href={`mailto:${inline.value}`}
                    className="text-highlight hover:underline"
                >
                    {inline.raw}
                </services.LinkComponent>
            );
        default:
            return null;
    }
}

function renderInlines(inlines: Inline[], services: MarkupServices): ReactNode {
    return inlines.map((inline, i) => renderInline(inline, i, services));
}

function renderList(block: ListBlock, key: number, services: MarkupServices): ReactNode {
    const Tag = block.ordered ? 'ol' : 'ul';
    return (
        <Tag key={key} start={block.ordered && block.start ? block.start : undefined}>
            {block.items.map((item, i) => renderListItem(item, i, services))}
        </Tag>
    );
}

function renderListItem(item: ListItemBlock, key: number, services: MarkupServices): ReactNode {
    return <li key={key}>{item.children.map((b, i) => renderBlock(b, i, services))}</li>;
}

function renderTable(block: TableBlock, key: number, services: MarkupServices): ReactNode {
    const align = (i: number) => block.align[i] ?? undefined;
    return (
        <div key={key} className="max-w-full overflow-x-auto">
            <table>
                <thead>
                    <tr>
                        {block.header.map((cell, i) => (
                            <th key={i} style={{ textAlign: align(i) }}>
                                {renderInlines(cell.children, services)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {block.rows.map((row, r) => (
                        <tr key={r}>
                            {row.map((cell, c) => (
                                <td key={c} style={{ textAlign: align(c) }}>
                                    {renderInlines(cell.children, services)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function renderBlock(block: Block, key: number, services: MarkupServices): ReactNode {
    switch (block.type) {
        case 'paragraph':
            return <p key={key}>{renderInlines(block.children, services)}</p>;
        case 'heading': {
            const Tag = `h${block.level}` as const;
            return <Tag key={key}>{renderInlines(block.children, services)}</Tag>;
        }
        case 'blockquote':
            return <blockquote key={key}>{block.children.map((b, i) => renderBlock(b, i, services))}</blockquote>;
        case 'list':
            return renderList(block, key, services);
        case 'listItem':
            return renderListItem(block, key, services);
        case 'table':
            return renderTable(block, key, services);
        case 'code':
            return (
                <pre key={key}>
                    <code>{block.value}</code>
                </pre>
            );
        case 'image':
            return <MarkupImage key={key} src={block.src} alt={block.alt} services={services} />;
        case 'thematicBreak':
            return <hr key={key} />;
        default:
            return null;
    }
}

/**
 * Renders a {@link Document} to DOM. Source-agnostic — it only ever sees typed
 * tokens + the {@link MarkupServices} from context. `allow` drops block types
 * (the article keep-list); entity chips come from the services or degrade to
 * plain styled text. See GH #10320.
 */
export const MarkupRenderer = memo<MarkupRendererProps>(function MarkupRenderer({ document, allow, plain, className }) {
    const services = useMarkupServices();
    const allowed = useMemo(() => new Set(allow ?? ALL_BLOCKS), [allow]);
    const rendered = useMemo(() => (plain ? flattenFormatting(document) : document), [document, plain]);

    const onImageActivate = services.onImageActivate;
    const activate = useMemo(() => {
        if (!onImageActivate) return undefined;
        const images = collectImageSrcs(rendered, services.resolveImageSrc);
        return (src: string) => onImageActivate({ src, images, index: Math.max(images.indexOf(src), 0) });
    }, [rendered, onImageActivate, services.resolveImageSrc]);

    return (
        <ImageActivateContext.Provider value={activate}>
            <div className={className}>
                {rendered.blocks
                    .filter((block) => allowed.has(block.type))
                    .map((block, i) => renderBlock(block, i, services))}
            </div>
        </ImageActivateContext.Provider>
    );
});
