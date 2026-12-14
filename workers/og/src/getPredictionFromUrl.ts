import { PredictionPlatform } from '@dimensiondev/enums';
import type { PolymarketEvent } from '@dimensiondev/polymarket/types';
import { parseJson } from '@dimensiondev/workers-shared/helpers/parseJson.js';
import type { Context } from 'hono';

import { getEventDetail } from '#/prediction/getEventDetail.js';
import { getPredictionProfile } from '#/prediction/getPredictionProfile.js';
import type { BetPortfolioItem, BetsEventDataForUI } from '#/prediction/types.js';
import {
    FIREFLY_POLYMARKET_EVENT_REGEX,
    POLYMARKET_EVENT_REGEX,
    POLYMARKET_PROFILE_USERNAME_REGEX,
    POLYMARKET_PROFILE_WALLET_REGEX,
} from '#/regexp.js';
import { searchPolymarketProfile } from '#/searchPolymarketProfile.js';

interface PredictionResult {
    prediction_profile?: BetPortfolioItem;
    prediction_event?: BetsEventDataForUI;
}

function formatPolymarketEvent(event: PolymarketEvent): BetsEventDataForUI {
    return {
        id: event.id,
        title: event.title,
        image: event.image,
        icon: event.icon,
        endTime: new Date(event.endDate).getTime(),
        isSingleEvent: event.markets.length === 1,
        platform: PredictionPlatform.Polymarket,
        status: event.closed ? 'ended' : 'active',
        markets: event.markets.map((market) => {
            const outcomeLabels = parseJson<string[]>(market.outcomes) ?? [];
            const outcomePrices = parseJson<string[]>(market.outcomePrices) ?? [];

            const outcomes = outcomeLabels.map((label, index) => ({
                id: `${market.id}-${index}`,
                label,
                price: outcomePrices[index] ?? '0',
            }));

            return {
                id: market.id,
                conditionId: market.conditionId,
                questionId: market.id,
                title: market.question,
                volume: market.volume,
                isResolved: market.closed && market.umaResolutionStatus === 'resolved',
                isClosed: market.closed,
                createTime: new Date(market.createdAt).getTime(),
                slug: market.slug,
                image: market.image,
                outcomes,
                bestAsk: market.bestAsk,
                bestBid: market.bestBid,
                question: market.question,
                active: market.active,
                groupItemTitle: market.groupItemTitle,
                groupItemThreshold: market.groupItemThreshold,
            };
        }),
        tags: event.tags?.map((tag) => ({
            id: tag.id,
            label: tag.label,
            slug: tag.slug,
        })),
        description: event.description,
        volume: event.volume,
        slug: event.slug,
        closed: event.closed,
        archived: event.archived,
        sortBy: event.sortBy,
        series: event.series?.map((s) => ({ recurrence: s.recurrence })),
        startDate: event.startDate,
    };
}

export async function getPredictionFromUrl(url: string, c: Context): Promise<PredictionResult | null> {
    try {
        // Polymarket profile with username
        const usernameMatch = url.match(POLYMARKET_PROFILE_USERNAME_REGEX);
        if (usernameMatch) {
            const username = usernameMatch[1];
            const proxyAddress = await searchPolymarketProfile(username, c);
            if (!proxyAddress) return null;

            const profile = await getPredictionProfile(PredictionPlatform.Polymarket, proxyAddress, c);
            if (!profile) return null;

            return { prediction_profile: profile };
        }

        // Polymarket profile with wallet
        const walletMatch = url.match(POLYMARKET_PROFILE_WALLET_REGEX);
        if (walletMatch) {
            const proxyAddress = walletMatch[1];
            const profile = await getPredictionProfile(PredictionPlatform.Polymarket, proxyAddress, c);
            if (!profile) return null;

            return { prediction_profile: profile };
        }

        // Polymarket event (polymarket.com or firefly.social share link)
        const eventMatch = url.match(POLYMARKET_EVENT_REGEX) ?? url.match(FIREFLY_POLYMARKET_EVENT_REGEX);
        if (eventMatch) {
            const slug = eventMatch[1];
            const eventData = await getEventDetail(PredictionPlatform.Polymarket, { id: slug }, c);
            if (!eventData) return null;

            const event = formatPolymarketEvent(eventData as PolymarketEvent);
            return { prediction_event: event };
        }

        return null;
    } catch (error) {
        console.error('[getPredictionFromUrl] Error:', error);
        return null;
    }
}
