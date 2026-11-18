'use client';

import { CornerDownLeftIcon } from '@dimensiondev/icons/CornerDownLeftIcon';
import { CodeBlock } from '@dimensiondev/ui/CodeBlock';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import {
    Children,
    type ComponentPropsWithoutRef,
    type ComponentType,
    createContext,
    isValidElement,
    memo,
    type ReactNode,
    useContext,
    useMemo,
    useRef,
} from 'react';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import type { PluggableList } from 'unified';

import { remarkCjkFriendlyStrong } from '#/cjkFriendlyStrong.js';
import { ClientToolCard, type RenderClientTool, RenderClientToolContext } from '#/ClientToolCard.js';
import { FireflyLink } from '#/FireflyLink.js';
import { parseFireflyLinkUrl } from '#/fireflyLinkData.js';
import { isolateFireflyUiComments, splitMarkdownWithClientTools } from '#/fireflyUi.js';
import { IncrementalMarkdownParser, REMARK_GFM_OPTIONS } from '#/incrementalMarkdown.js';
import { rewriteInlineFootnotes } from '#/inlineFootnotes.js';
import { MarkdownPrice } from '#/LocalPrice.js';
import { LocalTime } from '#/LocalTime.js';
import css from '#/Markdown.module.css';
import { handleMarkdownFragmentClick } from '#/markdownFragmentScroll.js';
import { MarkdownLink, type MarkdownLinkProps } from '#/MarkdownLink.js';
import { inlineCodeHttpUrl, remoteImageUrl, sanitizeUrl } from '#/markdownSafeUrl.js';
import { remarkPriceTags } from '#/priceTags.js';
import { rewriteSearchCitations, type SearchCitationSource } from '#/searchCitations.js';
import { SocialEntityHoverContext } from '#/SocialEntityHoverContext.js';
import { EMPTY_SOCIAL_ENTITY_HOVER_INDEX, indexSocialEntityCards } from '#/socialEntityHoverIndex.js';
import { remarkTimeTags } from '#/timeTags.js';

export type { RenderClientTool } from '#/ClientToolCard.js';
export type { SearchCitationSource } from '#/searchCitations.js';

export interface MarkdownProps {
    children: string;
    /** Skip syntax highlighting and re-parse only the unfrozen tail. */
    streaming?: boolean;
    /** Override the default chip/preview link. Chat passes a worker-backed preview. */
    LinkComponent?: ComponentType<MarkdownLinkProps>;
    /**
     * Per-`web_search` result lists, in call order. Turns DeepSeek
     * `turn0search0` cite tokens into numbered footnote marks.
     */
    citationTurns?: ReadonlyArray<readonly SearchCitationSource[]>;
    /** Host-owned client-tool cards (sandbox open/download). Omit for the default widgets. */
    renderClientTool?: RenderClientTool;
    /** Render links to firefly.social pages as entity chips (agent replies). */
    fireflyLinks?: boolean;
    /**
     * Footnote list to append, for a host that numbered the cite tokens itself
     * because it renders one reply as several documents.
     */
    sources?: readonly SearchCitationSource[];
}

const REMARK_PLUGINS: PluggableList = [
    [remarkGfm, REMARK_GFM_OPTIONS],
    remarkCjkFriendlyStrong,
    remarkTimeTags,
    remarkPriceTags,
];
const REHYPE_HIGHLIGHT = [rehypeHighlight];

const LinkComponentContext = createContext<ComponentType<MarkdownLinkProps>>(MarkdownLink);
const FenceContext = createContext(false);
const FireflyLinksContext = createContext(false);

function Fence({ children }: { children: ReactNode }) {
    return <FenceContext.Provider value>{children}</FenceContext.Provider>;
}

type MarkdownElement<Tag extends 'table' | 'a' | 'img' | 'code' | 'pre'> = ComponentPropsWithoutRef<Tag> & ExtraProps;

function nodeText(node: ReactNode): string {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(nodeText).join('');
    if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
    return '';
}

function Table({ children, node: _node, ...props }: MarkdownElement<'table'>) {
    return (
        <div className={css.tableScroll}>
            <table {...props}>{children}</table>
        </div>
    );
}

function hostnameOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./i, '');
    } catch {
        return '';
    }
}

function isFootnoteBackref(props: object): boolean {
    return 'data-footnote-backref' in props;
}

function isFootnoteRef(props: object): boolean {
    return 'data-footnote-ref' in props;
}

function Anchor({ href, children, node: _node, title, className, ...props }: MarkdownElement<'a'>) {
    const LinkComponent = useContext(LinkComponentContext);
    const fireflyLinks = useContext(FireflyLinksContext);
    const safeHref = sanitizeUrl(href ?? '');
    if (safeHref === '') return children;
    if (isFootnoteBackref(props)) {
        return (
            <a
                {...props}
                className={cn(css.footnoteBackref, className)}
                href={safeHref}
                onClick={(event) => handleMarkdownFragmentClick(event, safeHref)}
            >
                <CornerDownLeftIcon width={14} height={14} aria-hidden />
            </a>
        );
    }
    const fireflyTarget = fireflyLinks ? parseFireflyLinkUrl(safeHref) : null;
    if (fireflyTarget) {
        const text = nodeText(children).trim();
        // A bare URL says nothing; let the chip derive a label from the link instead.
        const label = text && text !== safeHref && !/^https?:\/\//i.test(text) ? text : undefined;
        return <FireflyLink target={fireflyTarget} href={safeHref} label={label} />;
    }
    if (isFootnoteRef(props)) {
        return (
            <a
                {...props}
                className={className}
                href={safeHref}
                onClick={(event) => handleMarkdownFragmentClick(event, safeHref)}
            >
                {children}
            </a>
        );
    }
    return (
        <LinkComponent href={safeHref} label={nodeText(children)} title={title} className={className} {...props}>
            {children}
        </LinkComponent>
    );
}

// Model output can be steered by prompt injection; an auto-loading image would send data
// to any host with no click, so remote images open only on click.
function Image({ src, alt }: MarkdownElement<'img'>) {
    const href = typeof src === 'string' ? src : '';
    const imageSrc = remoteImageUrl(sanitizeUrl(href));
    if (imageSrc === undefined) {
        return <span className={css.imageAlt}>{alt}</span>;
    }
    return (
        <a href={imageSrc} target="_blank" rel="noopener noreferrer" className={css.imageAlt}>
            {alt || hostnameOf(imageSrc) || imageSrc}
        </a>
    );
}

function Code({ className, children, node: _node, ...props }: MarkdownElement<'code'>) {
    const inFence = useContext(FenceContext);
    if (inFence)
        return (
            <code className={className} {...props}>
                {children}
            </code>
        );
    const value = nodeText(children).replace(/\r?\n|\r/g, ' ');
    const href = inlineCodeHttpUrl(value);
    if (href !== undefined) {
        return <Anchor href={href}>{value}</Anchor>;
    }
    return (
        <code className={className} {...props}>
            {children}
        </code>
    );
}

function Pre({ children, node: _node, streaming, ...props }: MarkdownElement<'pre'> & { streaming: boolean }) {
    const { t } = useLingui();
    const text = nodeText(children);
    const display = text.endsWith('\n') ? text.slice(0, -1) : text;
    if (display === '') {
        return (
            <Fence>
                <pre {...props}>{children}</pre>
            </Fence>
        );
    }
    const codeChild = Children.toArray(children).find(isValidElement);
    const className =
        isValidElement<{ className?: string }>(codeChild) && typeof codeChild.props.className === 'string'
            ? codeChild.props.className
            : '';
    const lang = streaming ? undefined : /language-([\w-]+)/.exec(className)?.[1];
    return (
        <Fence>
            <CodeBlock code={display} lang={lang} copyLabel={t`Copy`} copiedLabel={t`Copied`}>
                {children}
            </CodeBlock>
        </Fence>
    );
}

function StreamingPre(props: MarkdownElement<'pre'>) {
    return <Pre {...props} streaming />;
}

function SettledPre(props: MarkdownElement<'pre'>) {
    return <Pre {...props} streaming={false} />;
}

function createComponents(pre: NonNullable<Components['pre']>): Components {
    return { table: Table, a: Anchor, img: Image, code: Code, pre, time: LocalTime, data: MarkdownPrice };
}

const STREAMING_COMPONENTS = createComponents(StreamingPre);
const SETTLED_COMPONENTS = createComponents(SettledPre);
const EMPTY_TURNS: ReadonlyArray<readonly SearchCitationSource[]> = [];

const SearchCitationFootnotes = memo(function SearchCitationFootnotes({
    citations,
}: {
    citations: readonly SearchCitationSource[];
}) {
    const { t } = useLingui();
    const LinkComponent = useContext(LinkComponentContext);
    return (
        <section className="footnotes">
            <h2>{t`Sources`}</h2>
            <ol>
                {citations.map((source) => {
                    const host = hostnameOf(source.url);
                    return (
                        <li key={source.url}>
                            <LinkComponent href={source.url} label={source.title} title={source.title}>
                                {source.title}
                            </LinkComponent>
                            {host && host !== source.title ? <span className={css.sourceHost}>{host}</span> : null}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
});

function MarkdownDocument({ source }: { source: string }) {
    return (
        <ReactMarkdown remarkPlugins={REMARK_PLUGINS} urlTransform={sanitizeUrl} components={STREAMING_COMPONENTS}>
            {source}
        </ReactMarkdown>
    );
}

function SettledMarkdownDocument({ source }: { source: string }) {
    return (
        <ReactMarkdown
            remarkPlugins={REMARK_PLUGINS}
            rehypePlugins={REHYPE_HIGHLIGHT}
            urlTransform={sanitizeUrl}
            components={SETTLED_COMPONENTS}
        >
            {source}
        </ReactMarkdown>
    );
}

function renderMarkdownSegments(source: string, streaming: boolean, keyPrefix: string | number): ReactNode[] {
    const segments = splitMarkdownWithClientTools(source);
    const Doc = streaming ? MarkdownDocument : SettledMarkdownDocument;
    const nodes: ReactNode[] = [];
    for (const [index, segment] of segments.entries()) {
        if (segment.type === 'client-tool') {
            nodes.push(
                <ClientToolCard key={`${keyPrefix}:tool:${index}`} name={segment.name} payload={segment.payload} />,
            );
            continue;
        }

        if (segment.text.trim() === '') continue;
        nodes.push(<Doc key={`${keyPrefix}:md:${index}`} source={segment.text} />);
    }

    return nodes;
}

/**
 * Streaming render state for one growing message: frozen blocks stay as
 * cached React elements so per-chunk work tracks the tail, not the whole reply.
 */
class StreamingMarkdownRenderer {
    private readonly parser = new IncrementalMarkdownParser();
    private generation = -1;
    private frozenCount = 0;
    private frozenElements: ReactNode[] = [];
    private lastText: string | null = null;
    private lastRendered: ReactNode[] = [];

    render(text: string): ReactNode[] {
        if (text === this.lastText) return this.lastRendered;
        const { frozen, tail, generation } = this.parser.update(text);
        if (generation !== this.generation) {
            this.generation = generation;
            this.frozenCount = 0;
            this.frozenElements = [];
        }
        if (frozen.length > this.frozenCount) {
            const batch = this.frozenElements.slice();
            for (const slice of frozen.slice(this.frozenCount)) {
                const source = text.slice(slice.start, slice.end);
                if (source) batch.push(...renderMarkdownSegments(source, true, slice.key));
            }

            this.frozenElements = batch;
            this.frozenCount = frozen.length;
        }
        const children = this.frozenElements.slice();
        for (const slice of tail) {
            const source = text.slice(slice.start, slice.end);
            if (source) children.push(...renderMarkdownSegments(source, true, slice.key));
        }

        this.lastText = text;
        this.lastRendered = children;
        return children;
    }
}

export const Markdown = memo(function Markdown({
    children,
    streaming = false,
    LinkComponent = MarkdownLink,
    citationTurns,
    renderClientTool,
    fireflyLinks = false,
    sources,
}: MarkdownProps) {
    const { text, citations } = useMemo(() => {
        const rewritten = rewriteSearchCitations(children, citationTurns ?? EMPTY_TURNS);
        return {
            text: isolateFireflyUiComments(rewriteInlineFootnotes(rewritten.text)),
            citations: rewritten.citations,
        };
    }, [children, citationTurns]);
    const hoverIndex = useMemo(
        () =>
            fireflyLinks ? indexSocialEntityCards(splitMarkdownWithClientTools(text)) : EMPTY_SOCIAL_ENTITY_HOVER_INDEX,
        [fireflyLinks, text],
    );
    const footnotes = sources ?? citations;
    const streamRef = useRef<StreamingMarkdownRenderer | null>(null);
    const content = useMemo(() => {
        if (!streaming) {
            streamRef.current = null;
            return renderMarkdownSegments(text, false, 'settled');
        }
        streamRef.current ??= new StreamingMarkdownRenderer();
        return streamRef.current.render(text);
    }, [text, streaming]);

    return (
        <SocialEntityHoverContext.Provider value={hoverIndex}>
            <FireflyLinksContext.Provider value={fireflyLinks}>
                <LinkComponentContext.Provider value={LinkComponent}>
                    <RenderClientToolContext.Provider value={renderClientTool}>
                        <div className={css.markdown}>
                            {content}
                            {footnotes.length > 0 ? <SearchCitationFootnotes citations={footnotes} /> : null}
                        </div>
                    </RenderClientToolContext.Provider>
                </LinkComponentContext.Provider>
            </FireflyLinksContext.Provider>
        </SocialEntityHoverContext.Provider>
    );
});
