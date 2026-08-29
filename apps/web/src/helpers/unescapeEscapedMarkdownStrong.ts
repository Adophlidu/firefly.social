/**
 * Mirror bodies often store `**` as `\*\*`. CommonMark then treats the
 * asterisks as literal text instead of strong emphasis.
 */
export function unescapeEscapedMarkdownStrong(markdown: string) {
    return markdown.replace(/\\\*\\\*/g, '**');
}
