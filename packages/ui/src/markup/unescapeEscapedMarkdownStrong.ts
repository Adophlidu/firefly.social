/**
 * Mirror bodies often store `**` as `\*\*`. CommonMark then treats the
 * asterisks as literal text instead of strong emphasis.
 *
 * Duplicated in apps/web/src/helpers/unescapeEscapedMarkdownStrong.ts, which
 * getArticleExcerpt.ts also uses; keep the two in sync.
 */
export function unescapeEscapedMarkdownStrong(markdown: string) {
    return markdown.replace(/\\\*\\\*/g, '**');
}
