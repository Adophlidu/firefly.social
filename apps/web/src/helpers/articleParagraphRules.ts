import type { Block, Document, Inline } from '@dimensiondev/markup';

const BLANK = /^[\s\u00a0\u200b]*$/;

function isBlank(inlines: Inline[]): boolean {
    return inlines.every((node) => (node.type === 'text' ? BLANK.test(node.value) : node.type === 'break'));
}

/** A paragraph whose only visible content is a single `**bold**` run (Mirror uses these as section titles). */
function isStandaloneStrong(inlines: Inline[]): boolean {
    let strong = 0;
    for (const node of inlines) {
        if (node.type === 'text') {
            if (!BLANK.test(node.value)) return false;
            continue;
        }
        if (node.type === 'break') return false;
        if (node.type === 'strong') {
            strong += 1;
            continue;
        }
        if (node.type === 'emphasis' && isStandaloneStrong(node.children)) {
            strong += 1;
            continue;
        }
        return false;
    }

    return strong === 1;
}

function mapBlocks(blocks: Block[]): Block[] {
    return blocks.flatMap((block): Block[] => {
        switch (block.type) {
            case 'paragraph':
                if (isBlank(block.children)) return [];
                if (isStandaloneStrong(block.children))
                    return [{ type: 'heading', level: 2, children: block.children }];
                return [block];
            case 'blockquote':
            case 'listItem':
                return [{ ...block, children: mapBlocks(block.children) }];
            case 'list':
                return [
                    { ...block, items: block.items.map((item) => ({ ...item, children: mapBlocks(item.children) })) },
                ];
            default:
                return [block];
        }
    });
}

/**
 * Article-body paragraph rules ported from the old ArticleMarkup: drop blank
 * paragraphs, and promote a standalone-bold paragraph to an `h2`. Runs on the
 * parsed Document before {@link MarkupRenderer}.
 */
export function applyArticleParagraphRules(document: Document): Document {
    return { blocks: mapBlocks(document.blocks) };
}
