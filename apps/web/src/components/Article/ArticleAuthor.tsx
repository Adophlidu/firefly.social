import { Avatar } from '@dimensiondev/ui/Avatar';
import { Time } from '@dimensiondev/ui/Time';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import type { HTMLProps } from 'react';

import { ConditionalLink } from '#/components/ConditionalLink.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { getArticleAuthorTarget, getArticleAuthorUrl } from '#/helpers/getArticleAuthorUrl.js';
import { useEnsName } from '#/hooks/useEnsName.js';
import type { Article } from '#/providers/types/Article.js';

interface Props extends HTMLProps<HTMLDivElement> {
    article: Article;
}

export function ArticleAuthor({ article, ...props }: Props) {
    const { data: ens } = useEnsName(article.author.id, !article.author.handle);

    const authorUrl = getArticleAuthorUrl(article);
    const target = getArticleAuthorTarget(article);

    const avatar = (
        <Avatar
            className="size-[15px]"
            src={article.author.avatar}
            size={15}
            alt={article.author.handle || article.author.id}
        />
    );

    const authorName =
        article.author.handle && !isValidAddressEthereum(article.author.handle)
            ? article.author.handle
            : ens || formatAddressEthereum(article.author.id, 4);
    return (
        <div {...props} className={classNames('flex items-center gap-2', props.className)}>
            <ConditionalLink href={authorUrl} className="relative z-1" target={target}>
                {avatar}
            </ConditionalLink>

            <ConditionalLink
                href={authorUrl}
                className="relative z-1 block truncate text-xs leading-4 text-secondary"
                target={target}
            >
                {authorName}
            </ConditionalLink>

            <Time dateTime={article.timestamp} className="whitespace-nowrap text-xs leading-4 text-secondary">
                <TimestampFormatter time={article.timestamp} />
            </Time>
        </div>
    );
}
