'use client';

import { detectEntities, type EntityKind, parseMarkdown } from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import {
    type MarkupLinkComponentProps,
    type MarkupServices,
    MarkupServicesProvider,
} from '@dimensiondev/ui/markupServices';
import { memo, useMemo } from 'react';

import { ExternalLink } from '#/components/Markup/MarkupLink/ExternalLink.js';
import { DisableItalicPlugin } from '#/components/Markup/plugins/DisableItalicPlugin.js';
import { MergeAdjacentTextPlugin } from '#/components/Markup/plugins/MergeAdjacentTextPlugin.js';

/** Prose only — URLs linkify, everything else is plain text. */
const ENABLED: EntityKind[] = ['url'];
/** Italic is disabled (`*x*` → literal `_x_`); adjacent text runs are merged. */
const REMARK_PLUGINS = [DisableItalicPlugin, MergeAdjacentTextPlugin];

function PredictionLink({ href }: MarkupLinkComponentProps) {
    return <ExternalLink title={href} />;
}

const PREDICTION_SERVICES: MarkupServices = {
    LinkComponent: PredictionLink,
    renderUrl: (url) => <ExternalLink title={url.raw} />,
};

interface PredictionDescriptionProps {
    children?: string | null;
    className?: string;
}

/**
 * A prediction-market event description. Markdown prose rendered paragraphs-only
 * (`allow: ['paragraph']` drops headings / lists / tables), keeping inline bold +
 * code, disabling italic, turning a single newline into a line break, and
 * linkifying bare URLs to external links. See GH #10320.
 */
export const PredictionDescription = memo<PredictionDescriptionProps>(function PredictionDescription({
    children,
    className,
}) {
    const document = useMemo(() => {
        const trimmed = children?.trim();
        if (!trimmed) return null;
        return detectEntities(parseMarkdown(trimmed, { gfm: false, hardBreaks: true, plugins: REMARK_PLUGINS }), {
            enabled: ENABLED,
        });
    }, [children]);

    if (!document) return null;

    return (
        <MarkupServicesProvider value={PREDICTION_SERVICES}>
            <MarkupRenderer document={document} allow={['paragraph']} className={className} />
        </MarkupServicesProvider>
    );
});
