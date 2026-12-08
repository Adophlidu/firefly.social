import { DESIGN_NAV } from '#/catalog/design-nav.js';
import { FLAT_CATALOG } from '#/catalog/registry.js';

export const dynamic = 'force-static';

export async function GET() {
    const lines: string[] = [];

    lines.push('# Firefly UI Catalog');
    lines.push('');
    lines.push('> Live documentation for reusable UI components from @dimensiondev/ui');
    lines.push('');
    lines.push(
        'Every component link below is the page as Markdown (usage, anatomy, props, accessibility). Drop the `.md` suffix for the live page with its rendered examples.',
    );
    lines.push('');

    lines.push('## Foundation Components');
    lines.push('');

    const foundationComponents = FLAT_CATALOG.filter((entry) => {
        const category = entry.category;
        return (
            category === 'buttons' ||
            category === 'overlays' ||
            category === 'feedback' ||
            category === 'media-icons' ||
            category === 'form-controls' ||
            category === 'data-display' ||
            category === 'navigation' ||
            category === 'lists' ||
            category === 'layout' ||
            category === 'markdown' ||
            category === 'markup'
        );
    });

    for (const entry of foundationComponents) {
        const url = `https://staging.firefly.social/ui/${entry.category}/${entry.slug}.md`;
        const importPath = `@dimensiondev/ui/${
            entry.slug
                .split('-')
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                .join('') ||
            entry.title
                .split(' ')
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                .join('')
        }`;
        lines.push(`- [${entry.title}](${url}) — ${entry.description} — Import: \`${importPath}\``);
    }

    lines.push('');
    lines.push('## Product Components');
    lines.push('');

    const productComponents = FLAT_CATALOG.filter((entry) => {
        const category = entry.category;
        return (
            category === 'chat' ||
            category === 'client-tools' ||
            category === 'openui' ||
            category === 'article' ||
            category === 'post-links' ||
            category === 'prediction' ||
            category === 'sports' ||
            category === 'snapshot' ||
            category === 'perps' ||
            category === 'token' ||
            category === 'calendar' ||
            category === 'signed-out' ||
            category === 'seasonal'
        );
    });

    for (const entry of productComponents) {
        const url = `https://staging.firefly.social/ui/${entry.category}/${entry.slug}.md`;
        lines.push(`- [${entry.title}](${url}) — ${entry.description}`);
    }

    lines.push('');
    lines.push('## Guidelines');
    lines.push('');
    lines.push(
        'Rules for button, icon button, badge, loading, skeleton, snackbar, empty state, menu and tabs are the "Guidelines" section of the matching component page above. These pages stand alone:',
    );
    lines.push('');

    const guidelinesGroup = DESIGN_NAV.find((group) => group.slug === 'guidelines');
    if (guidelinesGroup) {
        for (const entry of guidelinesGroup.entries) {
            const url = `https://staging.firefly.social/ui${entry.href}`;
            lines.push(`- [${entry.title}](${url}) — ${entry.description}`);
        }
    }

    lines.push('');
    lines.push('## Design Tokens');
    lines.push('');

    for (const group of DESIGN_NAV) {
        if (group.slug === 'guidelines') continue;

        for (const entry of group.entries) {
            const url = `https://staging.firefly.social/ui${entry.href}`;
            lines.push(`- [${entry.title}](${url}) — ${entry.description}`);
        }
    }

    const content = lines.join('\n');

    return new Response(content, {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
        },
    });
}
