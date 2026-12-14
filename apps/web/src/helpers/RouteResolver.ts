import {
    PageRoute,
    type PredictionPlatform,
    type ProfileCategory,
    type ProfilePageSource,
    type SignupStep,
    type Source,
    type TipsDetailViewType,
} from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import urlcat from 'urlcat';

import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import type { PredictionCategoryTab } from '#/helpers/prediction/category/constants.js';
import { isPredictionCategoryPathTab } from '#/helpers/prediction/category/splitPredictionCategoryTab.js';

export class RouteResolver {
    static tx(chainId: number | string, hash: string, view?: TipsDetailViewType) {
        return urlcat(SITE_URL, '/tx/:chainId/:hash', {
            chainId,
            hash,
            view,
        });
    }

    static signup(step?: SignupStep) {
        return urlcat(SITE_URL, '/signup', {
            step,
        });
    }

    static swap() {}
    static profile(
        profile: {
            source: ProfilePageSource | Source.Firefly;
            profileId?: string;
            handle?: string;
            namespace?: string;
        },
        category?: ProfileCategory,
        isCurrentProfile?: boolean,
    ) {
        return getProfileUrl(profile, category, isCurrentProfile);
    }
    static post() {}
    static club() {}
    static token() {}
    static article() {}
    static betsProfile(
        address: string,
        {
            subPath,
            platform,
        }: {
            platform: PredictionPlatform;
            subPath?: 'trades' | 'positions';
        },
    ) {
        return urlcat(`/${platform}/profile/:address`, {
            address,
            tab: subPath,
        });
    }
    /** A Hyperliquid trader's page: trading stats, open positions and trade history. */
    static perpsProfile(address: string, tab?: 'positions' | 'trades') {
        return urlcat('/perps/profile/:address', { address, tab });
    }
    static perpsLeaderboard() {
        return '/perps/leaderboard';
    }
    static betsEventDetail(
        platform: PredictionPlatform,
        eventId: string,
        options?: { multiple?: boolean; appendRoot?: boolean; chartView?: 'stats' | 'stream' },
    ) {
        const appendRoot = options?.appendRoot ?? false;
        return urlcat(appendRoot ? SITE_URL : '', '/:platform/event/:eventId', {
            platform,
            eventId,
            type: options?.multiple ? 'multi' : undefined,
            'chart-view': options?.chartView,
        });
    }
    static explorePrediction({
        slug,
        subSlug,
        appendRoot = true,
    }: {
        slug?: string;
        subSlug?: string;
        appendRoot?: boolean;
    }) {
        return urlcat(appendRoot ? SITE_URL : '', `/explore/prediction/:slug`, {
            slug: slug || 'trending',
            subSlug: subSlug || undefined,
        });
    }

    static predictionCategory({
        slugs,
        tab,
        appendRoot = true,
    }: {
        // Path mirrors the slug tree: `[primary, secondary?, tertiary?]`. A single string is
        // normalized to a one-segment path. Slugs are joined verbatim (no encoding) so the
        // multi-segment catch-all route receives a real `/primary/secondary/tertiary` path.
        slugs: string | string[];
        /** Games is the bare URL; the other tabs are a trailing segment (FW-8439). */
        tab?: PredictionCategoryTab;
        appendRoot?: boolean;
    }) {
        const segments = (Array.isArray(slugs) ? slugs : [slugs]).filter(Boolean);
        const path = segments.join('/') || 'trending';
        const tabSegment = isPredictionCategoryPathTab(tab) ? `/${tab}` : '';
        return urlcat(appendRoot ? SITE_URL : '', `/predictions/category/${path}${tabSegment}`);
    }

    static cards() {
        return PageRoute.Cards;
    }

    static cardPack(slug: string) {
        return urlcat(PageRoute.Cards, '/pack/:slug', { slug });
    }

    static card(tokenId: string) {
        return urlcat(PageRoute.Cards, '/card/:tokenId', { tokenId });
    }
}
