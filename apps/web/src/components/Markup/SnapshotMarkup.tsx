import { SNAPSHOT_IPFS_GATEWAY_URL } from '@dimensiondev/constants/static';
import { Code } from '@dimensiondev/ui/Code';
import { classNames } from '@dimensiondev/utils/classNames';
import { type ComponentPropsWithoutRef, type ComponentType, memo } from 'react';
import ReactMarkdown, { type ExtraProps, type Options } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import linkifyRegex from 'remark-linkify-regex';

import { HashTagLink } from '#/components/Markup/plugins/HashTagLink.js';
import { ImageAsset } from '#/components/Posts/ImageAsset.js';
import { BIO_TWITTER_PROFILE_REGEX, MENTION_REGEX, SYMBOL_REGEX, URL_REGEX } from '#/constants/regexp.js';
import { sanitizeDStorageUrl } from '#/helpers/sanitizeDStorageUrl.js';
import type { Pluggable } from '#/types/utility.js';

const PLUGINS: Pluggable[] = [
    remarkGfm,
    remarkBreaks,
    linkifyRegex(MENTION_REGEX),
    HashTagLink(),
    linkifyRegex(SYMBOL_REGEX),
    linkifyRegex(BIO_TWITTER_PROFILE_REGEX),
    linkifyRegex(URL_REGEX),
];

const img = (props: React.DetailedHTMLProps<React.ImgHTMLAttributes<HTMLImageElement>, HTMLImageElement>) => {
    const propsSrc = props.src as string; // FIXME: blob URL issue
    const src = sanitizeDStorageUrl(propsSrc, SNAPSHOT_IPFS_GATEWAY_URL);
    return <ImageAsset {...props} src={src} alt={src} width={1000} height={1000} />;
};

function Table({ children, node: _node, ...props }: ComponentPropsWithoutRef<'table'> & ExtraProps) {
    return (
        <div className="max-w-full overflow-x-auto">
            <table {...props}>{children}</table>
        </div>
    );
}

export const SnapshotMarkup: ComponentType<Options> = memo<Options>(function SnapshotMarkup({ children, ...rest }) {
    return (
        <ReactMarkdown
            {...rest}
            className={classNames('snapshot-markup', rest.className)}
            remarkPlugins={PLUGINS}
            components={{
                code: Code,
                img,
                table: Table,
                ...rest.components,
            }}
        >
            {(children || '').trim()}
        </ReactMarkdown>
    );
});
