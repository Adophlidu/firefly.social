import { Children, Fragment, isValidElement, type ReactNode } from 'react';

/**
 * Flattens the static JSX of a guideline rule into Markdown: text stays text, `<code>` becomes
 * backticks, `<strong>` and `<em>` keep their emphasis. Anything else contributes its children.
 * Rule text is plain JSX written for this purpose, so function components are not expanded.
 */
export function reactNodeToMarkdown(node: ReactNode): string {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return Children.toArray(node).map(reactNodeToMarkdown).join('');
    if (!isValidElement<{ children?: ReactNode }>(node)) return '';
    if (typeof node.type === 'function') return '';

    const inner = reactNodeToMarkdown(node.props.children);
    if ((node.type as unknown) === Fragment) return inner;

    switch (node.type) {
        case 'code':
            return `\`${inner}\``;
        case 'strong':
            return `**${inner}**`;
        case 'em':
            return `*${inner}*`;
        default:
            return inner;
    }
}
