'use client';

import { ArticleClientCard } from '@dimensiondev/ui/ArticleClientCard';
import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';
import { DataChartCard } from '@dimensiondev/ui/DataChartCard';
import { EntityListCard } from '@dimensiondev/ui/EntityListCard';
import { ImageGalleryCard } from '@dimensiondev/ui/ImageGalleryCard';
import { KnowledgeCard } from '@dimensiondev/ui/KnowledgeCard';
import { PerpsCard } from '@dimensiondev/ui/PerpsCard';
import { PostDraftCard } from '@dimensiondev/ui/PostDraftCard';
import { PredictionEventCard } from '@dimensiondev/ui/PredictionEventCard';
import { PredictionTraderCard } from '@dimensiondev/ui/PredictionTraderCard';
import { PriceChartCard } from '@dimensiondev/ui/PriceChartCard';
import { SandboxPreviewCard } from '@dimensiondev/ui/SandboxPreviewCard';
import { SocialPostCard } from '@dimensiondev/ui/SocialPostCard';
import { SocialProfileCard } from '@dimensiondev/ui/SocialProfileCard';
import { TokenCard } from '@dimensiondev/ui/TokenCard';
import { TransactionCard } from '@dimensiondev/ui/TransactionCard';
import { WalletCard } from '@dimensiondev/ui/WalletCard';
import { useLingui } from '@lingui/react/macro';
import { createContext, memo, type ReactNode, useContext } from 'react';

import { parseArticleCardPayload } from '#/articleCardData.js';
import { parseDataChartPayload } from '#/dataChartData.js';
import { parseEntityListPayload } from '#/entityListData.js';
import { parseImageGalleryPayload } from '#/imageGalleryData.js';
import { parseKnowledgeCardPayload } from '#/knowledgeCardData.js';
import { parsePerpsCardPayload } from '#/perpsCardData.js';
import { parsePostDraftCardPayload } from '#/postDraftCardData.js';
import { parsePredictionEventPayload } from '#/predictionEventData.js';
import { parsePredictionTraderPayload } from '#/predictionTraderData.js';
import { parsePriceChartPayload } from '#/priceChartSeries.js';
import { parseSandboxPreviewPayload, sandboxPreviewPageName } from '#/sandboxPreview.js';
import { parseChannelCardPayload, parseSocialPostPayload, parseSocialProfilePayload } from '#/socialEntityCardData.js';
import { parseTokenCardPayload } from '#/tokenCardData.js';
import { parseTransactionCardPayload } from '#/transactionCardData.js';
import { parseWalletCardPayload } from '#/walletCardData.js';

export interface ClientToolCardProps {
    name: string;
    payload: Record<string, unknown>;
    /** Tighter layout for cards attached to a user message or the composer. */
    compact?: boolean;
}

/** Return a node to replace the default card, `null` to hide, or `undefined` to fall through. */
export type RenderClientTool = (
    name: string,
    payload: Record<string, unknown>,
    options?: { compact?: boolean },
) => ReactNode | undefined;

export const RenderClientToolContext = createContext<RenderClientTool | undefined>(undefined);

const SandboxPreviewClientCard = memo(function SandboxPreviewClientCard({
    payload,
}: {
    payload: Record<string, unknown>;
}) {
    const { t } = useLingui();
    const parsed = parseSandboxPreviewPayload(payload);
    if (!parsed) return null;
    const title = parsed.title ?? sandboxPreviewPageName(parsed.url) ?? t`Index`;
    return (
        <SandboxPreviewCard
            className="my-4"
            title={title}
            kind={parsed.kind}
            onClick={() => {
                window.open(parsed.url, '_blank', 'noopener,noreferrer');
            }}
        />
    );
});

export const ClientToolCard = memo(function ClientToolCard({ name, payload, compact }: ClientToolCardProps) {
    const renderClientTool = useContext(RenderClientToolContext);
    const custom = renderClientTool?.(name, payload, { compact });
    if (custom !== undefined) return custom;

    if (name === '@firefly/price-chart') {
        const parsed = parsePriceChartPayload(payload);
        if (!parsed) return null;
        return <PriceChartCard ticker={parsed.ticker} id={parsed.id} title={parsed.title} range={parsed.range} />;
    }

    if (name === '@firefly/token-card') {
        const target = parseTokenCardPayload(payload);
        if (!target) return null;
        return <TokenCard target={target} />;
    }

    if (name === '@firefly/perps-card') {
        const target = parsePerpsCardPayload(payload);
        if (!target) return null;
        return <PerpsCard target={target} />;
    }

    if (name === '@firefly/prediction-event') {
        const target = parsePredictionEventPayload(payload);
        if (!target) return null;
        return <PredictionEventCard target={target} />;
    }

    if (name === '@firefly/prediction-trader') {
        const target = parsePredictionTraderPayload(payload);
        if (!target) return null;
        return <PredictionTraderCard target={target} />;
    }

    if (name === '@firefly/article-card') {
        const target = parseArticleCardPayload(payload);
        if (!target) return null;
        return <ArticleClientCard target={target} />;
    }

    if (name === '@firefly/wallet-card') {
        const target = parseWalletCardPayload(payload);
        if (!target) return null;
        return <WalletCard target={target} />;
    }

    if (name === '@firefly/transaction-card') {
        const target = parseTransactionCardPayload(payload);
        if (!target) return null;
        return <TransactionCard target={target} />;
    }

    if (name === '@firefly/sandbox-preview') {
        return <SandboxPreviewClientCard payload={payload} />;
    }

    if (name === '@firefly/social-post') {
        const data = parseSocialPostPayload(payload);
        if (!data) return null;
        return <SocialPostCard data={data} compact={compact} />;
    }

    if (name === '@firefly/social-profile') {
        const data = parseSocialProfilePayload(payload);
        if (!data) return null;
        return <SocialProfileCard data={data} compact={compact} />;
    }

    if (name === '@firefly/social-channel') {
        const data = parseChannelCardPayload(payload);
        if (!data) return null;
        return <ChannelClientCard data={data} compact={compact} />;
    }

    if (name === '@firefly/image-gallery') {
        const data = parseImageGalleryPayload(payload);
        if (!data) return null;
        return <ImageGalleryCard data={data} />;
    }

    if (name === '@firefly/data-chart') {
        const data = parseDataChartPayload(payload);
        if (!data) return null;
        return <DataChartCard data={data} />;
    }

    if (name === '@firefly/knowledge-card') {
        const data = parseKnowledgeCardPayload(payload);
        if (!data) return null;
        return <KnowledgeCard data={data} />;
    }

    if (name === '@firefly/post-draft') {
        // Copy only: "Edit & publish" needs a host composer, which the app adds through `RenderClientToolContext`.
        const data = parsePostDraftCardPayload(payload);
        if (!data) return null;
        return <PostDraftCard data={data} />;
    }

    if (name === '@firefly/entity-list') {
        const data = parseEntityListPayload(payload);
        if (!data) return null;
        return <EntityListCard data={data} />;
    }

    return (
        <div className="border-line bg-lightBg my-4 min-w-0 max-w-md overflow-hidden rounded-2xl border">
            <div className="border-line text-main truncate border-b px-3 py-2 font-mono text-xs font-medium">
                {name}
            </div>
            <pre className="text-second !m-0 overflow-x-auto p-3 font-mono text-xs leading-5">
                {JSON.stringify(payload, null, 2)}
            </pre>
        </div>
    );
});
