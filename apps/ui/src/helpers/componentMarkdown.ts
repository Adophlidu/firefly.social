import { COMPONENT_ACCESSIBILITY } from '#/catalog/component-accessibility.js';
import { COMPONENT_ANATOMY } from '#/catalog/component-anatomy.js';
import { COMPONENT_GUIDELINES } from '#/catalog/component-guidelines.js';
import { COMPONENT_PROPS } from '#/catalog/component-props.js';
import { GUIDELINE_BODIES } from '#/catalog/guideline-bodies.js';
import { MERGED_GUIDELINES, mergedGuidelinePath } from '#/catalog/merged-guidelines.js';
import type { FlatCatalogEntry } from '#/catalog/registry.js';
import { resolveUsage } from '#/helpers/demoSource.js';
import { reactNodeToMarkdown } from '#/helpers/reactNodeToMarkdown.js';

/** Table cells cannot hold a raw pipe or a line break. */
function cell(text: string) {
    return text.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

/** The per-page Markdown for one catalog entry: what `/ui/<category>/<slug>.md` serves. */
export async function buildComponentMarkdown(entry: FlatCatalogEntry): Promise<string> {
    const lines: string[] = [];
    lines.push(`# ${entry.title}`, '', entry.description, '');
    lines.push(`Page: /ui/${entry.category}/${entry.slug}`, '');

    if (entry.referenceOnly) {
        lines.push('> Reference only: a style reference, not a live `@dimensiondev/ui` export.', '');
    }

    for (const example of entry.examples) {
        if (example.label) lines.push(`## ${example.label}`, '');
        if (example.description) lines.push(example.description, '');
        const code = (await resolveUsage(example.usage)).trimEnd();
        lines.push('```tsx', code, '```', '');
    }

    const anatomy = COMPONENT_ANATOMY[entry.slug];
    if (anatomy) {
        lines.push('## Anatomy', '');
        if (anatomy.description) lines.push(anatomy.description, '');

        for (const part of anatomy.parts) lines.push(`- \`${part.name}\`: ${part.description}`);

        lines.push('', '```tsx', anatomy.code, '```', '');
    }

    const props = COMPONENT_PROPS[entry.slug];
    if (props) {
        lines.push('## Props', '', '| Name | Type | Default | Description |', '| --- | --- | --- | --- |');

        for (const prop of props) {
            lines.push(
                `| \`${prop.name}\` | \`${cell(prop.type)}\` | ${prop.default ? `\`${cell(prop.default)}\`` : '—'} | ${cell(prop.description)} |`,
            );
        }

        lines.push('');
    }

    const accessibility = COMPONENT_ACCESSIBILITY[entry.slug];
    if (accessibility) {
        lines.push('## Accessibility', '');
        const groups = [
            ['Keyboard', accessibility.keyboard],
            ['Focus', accessibility.focus],
            ['ARIA', accessibility.aria],
            ['Reduced motion', accessibility.motion],
        ] as const;
        for (const [label, items] of groups) {
            lines.push(`### ${label}`, '');

            for (const item of items) lines.push(`- ${item}`);

            lines.push('');
        }
    }

    const guideline = COMPONENT_GUIDELINES[entry.slug];
    if (guideline) {
        const merged = MERGED_GUIDELINES[guideline.slug];
        const body = merged?.component === entry.slug ? GUIDELINE_BODIES[guideline.slug] : undefined;
        if (body) {
            lines.push('## Guidelines', '');
            body.rules.forEach((rule, index) => {
                lines.push(
                    `${index + 1}. **${rule.title}.** ${reactNodeToMarkdown(rule.detail).replace(/\s+/g, ' ').trim()}`,
                );
            });
            lines.push('');
        } else {
            const href = mergedGuidelinePath(guideline.slug) ?? guideline.href;
            lines.push('## Guidelines', '', `See ${guideline.title}: /ui${href}`, '');
        }
    }

    return `${lines.join('\n').trimEnd()}\n`;
}
