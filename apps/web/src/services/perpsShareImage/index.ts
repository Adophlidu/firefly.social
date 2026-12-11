import { resolvePerpsMarketIconBackground } from '@dimensiondev/perps-core/utils';
import { removeVS16s } from '@dimensiondev/utils/removeVS16s';
import satori from 'satori';

import type { PerpsRecapShareImageParams, PerpsShareImageParams } from '#/helpers/perpsShareImage.js';
import { fetchPerpsCoinIconAsDataUri } from '#/services/fetchPerpsCoinIcon.js';
import { getSatoriFonts } from '#/services/getSatoriFonts.js';
import {
    buildPerpsRecapShareTree,
    buildPerpsShareTree,
    PERPS_SHARE_IMAGE_HEIGHT,
    PERPS_SHARE_IMAGE_WIDTH,
} from '#/services/perpsShareImage/render.js';
import { fetchImageAsDataUri } from '#/services/polymarketShareImage/assets.js';
import { loadEmojiGraphemeImages, rasterizeSvg } from '#/services/polymarketShareImage/index.js';

// Hiragana/Katakana/CJK/Hangul — load the heavy NotoSansSC face only when the name needs it.
const CJK_PATTERN = /[　-〿぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]/;

/**
 * Renders the perps position share card to PNG bytes: satori lays the card out, resvg rasterizes
 * it. The coin icon and the avatar are re-encoded to PNG first, and emoji in the name become
 * Twemoji images, as on the prediction cards.
 */
export async function createPerpsShareImage(params: PerpsShareImageParams): Promise<Buffer> {
    // satori cannot segment VS16 selectors, which breaks the emoji image lookup.
    const displayName = removeVS16s(params.identity.displayName);
    const safeParams = { ...params, identity: { ...params.identity, displayName } };

    const [fonts, graphemeImages, coinIcon, avatar] = await Promise.all([
        getSatoriFonts(CJK_PATTERN.test(displayName) ? ['Inter', 'Bedstead', 'NotoSansSC'] : ['Inter', 'Bedstead']),
        loadEmojiGraphemeImages(displayName),
        fetchPerpsCoinIconAsDataUri(params.coin, 176),
        fetchImageAsDataUri(params.identity.avatarUrl),
    ]);

    const tree = buildPerpsShareTree(safeParams, {
        coinIcon,
        coinIconBackground: resolvePerpsMarketIconBackground(params.coin),
        avatar,
    });
    return renderPerpsCard(tree, fonts, graphemeImages);
}

/** Renders the weekly recap card; the coin icon is the most traded market's, when there is one. */
export async function createPerpsRecapShareImage(params: PerpsRecapShareImageParams): Promise<Buffer> {
    const displayName = removeVS16s(params.identity.displayName);
    const safeParams = { ...params, identity: { ...params.identity, displayName } };
    const coin = params.mostTradedCoin;

    const [fonts, graphemeImages, coinIcon, avatar] = await Promise.all([
        getSatoriFonts(CJK_PATTERN.test(displayName) ? ['Inter', 'Bedstead', 'NotoSansSC'] : ['Inter', 'Bedstead']),
        loadEmojiGraphemeImages(displayName),
        coin ? fetchPerpsCoinIconAsDataUri(coin, 176) : null,
        fetchImageAsDataUri(params.identity.avatarUrl),
    ]);

    const tree = buildPerpsRecapShareTree(safeParams, {
        coinIcon,
        coinIconBackground: coin ? resolvePerpsMarketIconBackground(coin) : undefined,
        avatar,
    });
    return renderPerpsCard(tree, fonts, graphemeImages);
}

async function renderPerpsCard(
    tree: ReturnType<typeof buildPerpsShareTree>,
    fonts: Awaited<ReturnType<typeof getSatoriFonts>>,
    graphemeImages: Awaited<ReturnType<typeof loadEmojiGraphemeImages>>,
): Promise<Buffer> {
    const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
        width: PERPS_SHARE_IMAGE_WIDTH,
        height: PERPS_SHARE_IMAGE_HEIGHT,
        fonts,
        graphemeImages,
    });

    return rasterizeSvg(svg, PERPS_SHARE_IMAGE_WIDTH, PERPS_SHARE_IMAGE_HEIGHT);
}
