import '@dimensiondev/ui/ArticleMarkup.css';

import type { CatalogCategory } from '#/catalog/types.js';
import {
    ArticleCardClickableDemo,
    ArticleCardExcerptDemo,
    ArticleCardWithCoverDemo,
} from '#/components/catalog/product/article/ArticleCardDemo.js';
import { ArticleCardTitleDemo } from '#/components/catalog/product/article/ArticleCardTitleDemo.js';
import { ArticleExcerptPreviewDemo } from '#/components/catalog/product/article/ArticleExcerptPreviewDemo.js';
import { ARTICLE_EXCERPT_PREVIEW_SAMPLES } from '#/components/catalog/product/article/articleExcerptPreviewSamples.js';
import {
    ArticleMarkupBodyDemo,
    ArticleMarkupClampedDemo,
} from '#/components/catalog/product/article/ArticleMarkupDemo.js';

export const articleCategory: CatalogCategory = {
    slug: 'article',
    section: 'product',
    label: 'Article',
    description:
        'Timeline cards for long-form posts (Mirror, Paragraph, Limo, Matters, X articles). The card shell, its clamped headline, and the no-hero inline preview are shared @dimensiondev/ui primitives; apps/web wraps them with the real Article type, cover resolution, author, and actions in components/Article/ArticleBody.tsx.',
    entries: [
        {
            slug: 'article-card',
            title: 'Article Card',
            description:
                'Live @dimensiondev/ui/ArticleCard — the timeline card shell. Slots for cover, title, inline excerpt, author, and actions; the excerpt only shows when there is no cover. Actions reveal at ≥619px. Pass href + LinkComponent for the overlay-link variant, or onClick for the whole-card ClickableArea variant.',
            examples: [
                {
                    label: 'with cover',
                    description:
                        'Hero image fills the same 510×260 frame as ArticleExcerptPreview; the excerpt slot is skipped.',
                    render: <ArticleCardWithCoverDemo />,
                    usage: `import { ArticleCard } from '@dimensiondev/ui/ArticleCard';
import { ArticleCardTitle } from '@dimensiondev/ui/ArticleCardTitle';

<ArticleCard
  cover={<img src={hero} alt={article.title} className="size-full object-cover" />}
  title={<ArticleCardTitle title={article.title} className="text-[18px]" />}
  author={<ArticleAuthor article={article} />}
  actions={isMedium ? <ArticleActions article={article} /> : null}
  href={articleUrl}
  ariaLabel={article.title}
  onHrefClick={handleClick}
  LinkComponent={Link}
/>`,
                },
                {
                    label: 'no cover',
                    description: 'Without a hero image the excerpt slot renders the flattened inline preview instead.',
                    render: <ArticleCardExcerptDemo />,
                    usage: `<ArticleCard
  title={<ArticleCardTitle title={article.title} className="text-[18px]" />}
  excerpt={<ArticleExcerptPreview markdown={preview} />}
  author={<ArticleAuthor article={article} />}
  href={articleUrl}
  LinkComponent={Link}
/>`,
                },
                {
                    label: 'clickable',
                    description:
                        'onClick turns the whole card into a ClickableArea (used in notifications). Takes precedence over href.',
                    render: <ArticleCardClickableDemo />,
                    usage: `<ArticleCard
  cover={<img src={hero} alt={article.title} className="size-full object-cover" />}
  title={<ArticleCardTitle title={article.title} className="text-[18px]" />}
  author={<ArticleAuthor article={article} />}
  onClick={handleClick}
/>`,
                },
            ],
        },
        {
            slug: 'article-card-title',
            title: 'Article Card Title',
            description:
                'Live @dimensiondev/ui/ArticleCardTitle — the two-line clamped headline shared by ArticleCard and the X-article card. Size comes from className (text-[18px] on the timeline, text-base for X articles). Pass clampHeightFallback={IS_SAFARI && IS_APPLE} because Safari on Apple ignores the line-clamp height.',
            examples: [
                {
                    label: 'text-[18px]',
                    description: 'Timeline size. The long headline clamps to two lines with an ellipsis.',
                    render: <ArticleCardTitleDemo size="text-[18px]" />,
                    usage: `import { ArticleCardTitle } from '@dimensiondev/ui/ArticleCardTitle';

<ArticleCardTitle
  title={article.title}
  className="text-[18px]"
  clampHeightFallback={IS_SAFARI && IS_APPLE}
/>`,
                },
                {
                    label: 'text-base',
                    description: 'X-article size.',
                    render: <ArticleCardTitleDemo size="text-base" />,
                    usage: `<ArticleCardTitle title={article.title} className="text-base" />`,
                },
            ],
        },
        {
            slug: 'article-excerpt-preview',
            title: 'Article Excerpt Preview',
            description:
                'Live @dimensiondev/ui/ArticleExcerptPreview — cover-sized inline preview used on article timeline cards when there is no hero image. Headings and lists flatten into one block; emphasis is parsed but rendered at regular weight.',
            examples: [
                {
                    label: 'timeline',
                    description: 'CJK article body, same 510×260 frame as a hero image.',
                    render: <ArticleExcerptPreviewDemo markdown={ARTICLE_EXCERPT_PREVIEW_SAMPLES.timeline} />,
                    usage: `import { ArticleExcerptPreview } from '@dimensiondev/ui/ArticleExcerptPreview';

<ArticleExcerptPreview markdown={preview} />`,
                },
                {
                    label: 'mixed markdown',
                    description: 'Headings, lists, and emphasis flatten into regular-weight inline text.',
                    render: <ArticleExcerptPreviewDemo markdown={ARTICLE_EXCERPT_PREVIEW_SAMPLES.mixed} />,
                    usage: `<ArticleExcerptPreview markdown={preview} />`,
                },
            ],
        },
        {
            slug: 'article-markup',
            title: 'Article Markup',
            description:
                'Live @dimensiondev/ui/ArticleMarkup — the full article-body renderer. Strips everything except a safe block subset, promotes a standalone-bold paragraph to an h2, drops blank paragraphs, linkifies emails / *.twitter handles / URLs, and highlights fenced code. Links and images render as plain elements here; apps/web injects its MarkupLink + confirm-leaving Link and ImageAsset in components/Markup/ArticleMarkup.tsx.',
            examples: [
                {
                    label: 'article body',
                    description:
                        'A standalone-bold lead promoted to a heading, an h2, a list, an autolinked URL, a linkified handle, and a blockquote.',
                    render: <ArticleMarkupBodyDemo />,
                    usage: `import { ArticleMarkup } from '@dimensiondev/ui/ArticleMarkup';

<ArticleMarkup className="markup break-words text-medium">{article.content}</ArticleMarkup>`,
                },
                {
                    label: 'clamped (X article)',
                    description:
                        'disableImage plus a fixed height and fade — the TwitterArticleBody preview. Images are dropped entirely.',
                    render: <ArticleMarkupClampedDemo />,
                    usage: `<ArticleMarkup disableImage className="markup break-words text-sm leading-[18px] text-secondary">
  {content}
</ArticleMarkup>`,
                },
            ],
        },
    ],
};
