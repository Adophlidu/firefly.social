import { SNAPSHOT_IPFS_GATEWAY_URL } from '@dimensiondev/constants/static';
import { classNames } from '@dimensiondev/utils/classNames';
import { type ComponentPropsWithoutRef, type ComponentType, memo } from 'react';
import ReactMarkdown, { type ExtraProps, type Options } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import linkifyRegex from 'remark-linkify-regex';

import { HashTagLink } from '#/markup/HashTagLink.js';
import { BIO_TWITTER_PROFILE_REGEX, MENTION_REGEX, SYMBOL_REGEX, URL_REGEX } from '#/markup/regexp.js';
import { sanitizeDStorageUrl } from '#/sanitizeDStorageUrl.js';

type Pluggable = NonNullable<Options['remarkPlugins']>[number];

const PLUGINS: Pluggable[] = [
    remarkGfm,
    remarkBreaks,
    linkifyRegex(MENTION_REGEX),
    HashTagLink(),
    linkifyRegex(SYMBOL_REGEX),
    linkifyRegex(BIO_TWITTER_PROFILE_REGEX),
    linkifyRegex(URL_REGEX),
];

function Img({ src, alt, node: _node, ...props }: ComponentPropsWithoutRef<'img'> & ExtraProps) {
    const href = sanitizeDStorageUrl(typeof src === 'string' ? src : '', SNAPSHOT_IPFS_GATEWAY_URL);
    return (
        // Remote markdown images are not on Next's allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img {...props} src={href} alt={alt ?? ''} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    );
}

function Table({ children, node: _node, ...props }: ComponentPropsWithoutRef<'table'> & ExtraProps) {
    return (
        <div className="max-w-full overflow-x-auto">
            <table {...props}>{children}</table>
        </div>
    );
}

/**
 * Markdown body for a Snapshot proposal. GitHub Flavored Markdown plus single-newline
 * line breaks, mention / $symbol / #hashtag / URL linkification, dStorage-gateway image
 * rewriting, and a horizontally scrollable table wrapper.
 *
 * @deprecated Superseded by `@dimensiondev/markup` + `@dimensiondev/ui/MarkupRenderer`
 * (apps/web/src/components/Markup/SnapshotMarkup.tsx). Kept only for the apps/ui
 * catalog demo; remove once every surface has migrated (#10320).
 */
export const SnapshotMarkup: ComponentType<Options> = memo<Options>(function SnapshotMarkup({ children, ...rest }) {
    return (
        <ReactMarkdown
            {...rest}
            className={classNames('snapshot-markup', rest.className)}
            remarkPlugins={PLUGINS}
            components={{
                img: Img,
                table: Table,
                ...rest.components,
            }}
        >
            {(children || '').trim()}
        </ReactMarkdown>
    );
});
