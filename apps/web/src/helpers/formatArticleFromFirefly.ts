import { MATTERS_ARTICLE_URL } from '@dimensiondev/constants/static';
import { ArticlePlatform, ArticleType, WatchType } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { first } from 'lodash-es';
import urlcat from 'urlcat';

import { getDisplayInfoName } from '#/helpers/getDisplayInfoName.js';
import { parseParagraphHtml } from '#/helpers/parseParagraphHtml.js';
import type { Article } from '#/providers/types/Article.js';
import type { Article as FireflyArticle } from '#/providers/types/Firefly.js';

function resolveArticleAuthor(article: FireflyArticle): Article['author'] {
    const isMattersArticle = article.platform === ArticlePlatform.Matters;
    const displayInfoName = getDisplayInfoName(article.displayInfo);
    let handle: string = displayInfoName || '';
    let userName: string = handle;
    let displayName: string = handle;
    let info = { ethAddress: '' };
    const authorId = article.owner;
    if (article.authorship) {
        if ('contributor' in article.authorship) {
            const formattedContributor = formatAddress(article.authorship.contributor, 4);
            handle = formattedContributor;
            userName = formattedContributor;
            displayName = formattedContributor;
            info = { ethAddress: article.authorship.contributor };
        } else {
            handle =
                (isMattersArticle ? article.authorship?.displayName : displayInfoName) ||
                article.authorship?.displayName ||
                article.authorship?.userName ||
                'NaN';
            userName = article.authorship.userName || '';
            displayName = article.authorship.displayName || '';
            info = article.authorship.info || { ethAddress: '' };
        }
    } else if (article.platform === ArticlePlatform.Paragraph && !handle) {
        const match = article.author.match(/https:\/\/paragraph.com\/@(.*)/);
        const paragraphAuthorHandle = match ? match[1] : '';
        if (paragraphAuthorHandle) {
            handle = paragraphAuthorHandle;
            userName = paragraphAuthorHandle;
            displayName = paragraphAuthorHandle;
            info = { ethAddress: authorId };
        } else if ('paragraph_raw_data' in article) {
            const paragraphAuthor = first(article.paragraph_raw_data?.contributors);
            if (paragraphAuthor) {
                handle = paragraphAuthor;
                userName = paragraphAuthor;
                displayName = paragraphAuthor;
                info = { ethAddress: authorId };
            }
        }
    }
    return {
        handle,
        avatar: article.displayInfo.avatar ?? '',
        id: authorId,
        // `followingSources` is the viewer's own follow-relationship to this author, one
        // entry per linked platform they follow them through; a `Wallet` entry whose
        // address matches the author means the viewer already watches this wallet.
        isFollowing:
            article.followingSources?.some(
                (source) => source.type === WatchType.Wallet && isSameEthereumAddress(source.walletAddress, authorId),
            ) ?? false,
        /** Article in timeline are all not muted */
        isMuted: false,
        username: userName,
        displayName,
        info,
    };
}

export function formatArticleFromFirefly(article: FireflyArticle): Article {
    const isMattersArticle = article.platform === ArticlePlatform.Matters;
    const contentBody =
        article.platform === ArticlePlatform.Paragraph &&
        article.paragraph_raw_data?.staticHtml &&
        article.paragraph_raw_data.json
            ? (parseParagraphHtml(article.paragraph_raw_data.staticHtml, article.paragraph_raw_data.json) ??
              article.paragraph_raw_data.staticHtml)
            : article.content.body;

    return {
        platform: article.platform,
        type: article.platform === ArticlePlatform.Limo ? ArticleType.Post : article.type,
        content: contentBody,
        title: article.content.title,
        author: resolveArticleAuthor(article),
        origin: isMattersArticle
            ? urlcat(MATTERS_ARTICLE_URL, { shortHash: article.article_id })
            : first(article.related_urls),
        id: article.article_id,
        hash: article.hash,
        timestamp: article.timestamp,
        coverUrl: article.cover_img_url,
        hasBookmarked: article.has_bookmarked,
        isLiked: article.is_like,
        likeCount: article.like_count,
        slug: article.paragraph_raw_data?.slug,
        // paragraph only
        json: article.paragraph_raw_data?.json,
        displayInfo: article.displayInfo,
        // matters only
        htmlContent: isMattersArticle ? article.contents.body : undefined,
        // firefly only
        customPayload: article.custom_payload,
    };
}
