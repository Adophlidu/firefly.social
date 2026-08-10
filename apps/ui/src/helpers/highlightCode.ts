import { createHighlighter, type Highlighter } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter() {
    highlighterPromise ??= createHighlighter({
        langs: ['tsx'],
        themes: ['github-light', 'github-dark'],
    });
    return highlighterPromise;
}

export async function highlightCode(code: string) {
    const highlighter = await getHighlighter();
    return highlighter.codeToHtml(code, {
        lang: 'tsx',
        themes: { light: 'github-light', dark: 'github-dark' },
    });
}
