/**
 * Mirror bodies often store `**` as `\*\*`; CommonMark then treats the asterisks
 * as literal text. Pass as `parseMarkdown`'s `preprocess` for article bodies.
 * (Also lives at apps/web/src/helpers/unescapeEscapedMarkdownStrong.ts for
 * getArticleExcerpt — keep in sync until that migrates.)
 */
export function unescapeEscapedMarkdownStrong(markdown: string): string {
    return markdown.replace(/\\\*\\\*/g, '**');
}
