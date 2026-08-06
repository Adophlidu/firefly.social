/* eslint-disable @next/next/no-img-element */

import { CACHE_AGE_INDEFINITE_ON_DISK } from '@dimensiondev/constants/static';
import { Source } from '@dimensiondev/enums';
import { resolvePerpsMarketIconBackground, resolvePerpsMarketIconUrl } from '@dimensiondev/perps-core/utils';
import type { NextRequestContext } from '@dimensiondev/types';
import { compose, removeTrailingZeros } from '@dimensiondev/utils';
import { formatAddress } from '@dimensiondev/web3/utils';
import { ImageResponse } from 'next/og.js';
import type { NextRequest } from 'next/server.js';
import type { HTMLProps } from 'react';
import { z } from 'zod';

import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { isPerpsActivityLong } from '#/components/Perps/perpsDirectionPresentation.js';
import { createProxyImageResponse } from '#/helpers/createProxyImageResponse.js';
import { fetchImageAsBase64 } from '#/helpers/fetchAvatarAsBase64.js';
import { formatPrice } from '#/helpers/formatPrice.js';
import { formatTokenUSD } from '#/helpers/formatTokenUSD.js';
import { getDefaultOgImageUrl } from '#/helpers/getDefaultOgImageUrl.js';
import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { getPublicUrl } from '#/helpers/getPublicUrl.js';
import { getSharerHandle } from '#/helpers/getSharerHandle.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { getPerpsDetail } from '#/providers/firefly/perps/getPerpsDetail.js';
import type { PerpsActivity } from '#/providers/types/Firefly.js';
import { getSatoriFonts } from '#/services/getSatoriFonts.js';

const OG_FONT_FAMILY = '"Inter", "NotoSans"';
const OG_FALLBACK_AVATAR = getPublicUrl('/image/firefly-light-avatar.png');

// TODO(perps-og): drop in a perps-specific background asset at /svg/perps-og-background.svg.
// Reusing the swap background keeps production OG fidelity until a dedicated asset is designed.
const PERPS_OG_BACKGROUND_SVG = getPublicUrl('/svg/swap-og-background.svg');

function Image({ src, ...props }: Pick<HTMLProps<'img'>, 'src' | 'alt' | 'width' | 'height' | 'style'>) {
    return <img alt="img" {...props} src={src} />;
}

function resolveActionLabel(action: string) {
    switch (action) {
        case 'Open':
            return 'Opened';
        case 'Close':
            return 'Closed';
        case 'Increased':
            return 'Increased';
        case 'Reduced':
            return 'Reduced';
        default:
            return action;
    }
}

async function PerpsOpenGraphImage({
    activity,
    sharerHandle,
}: {
    activity: PerpsActivity;
    sharerHandle?: string | null;
}) {
    const walletAddress = activity.wallet || activity.owner;
    const coinName = toPerpsCoinDisplayName(activity.coin);
    const logoUrl = activity.coin_info?.logo ?? resolvePerpsMarketIconUrl(activity.coin);
    const coinLogo = await fetchImageAsBase64(logoUrl, OG_FALLBACK_AVATAR);

    const avatarUrl =
        activity.displayInfo?.fireflyAvatarUrl ||
        activity.displayInfo?.avatarUrl ||
        getStampAvatarByProfileId(Source.Wallet, walletAddress);
    const avatar = await fetchImageAsBase64(avatarUrl, OG_FALLBACK_AVATAR);

    const isLong = isPerpsActivityLong(activity);
    const actionLabel = resolveActionLabel(activity.action);
    const directionLabel =
        (activity.leverage_setting ? `${removeTrailingZeros(activity.leverage_setting)}x ` : '') +
        (isLong ? 'Long' : 'Short');
    const notional = formatTokenUSD(activity.notional);
    const price = formatPrice(activity.avg_px);

    return (
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                position: 'relative',
            }}
        >
            <Image
                src={PERPS_OG_BACKGROUND_SVG}
                alt="perps-og-background"
                width={1200}
                height={630}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '1200px',
                    height: '630px',
                    objectFit: 'cover',
                }}
            />
            {sharerHandle ? (
                <div
                    style={{
                        position: 'absolute',
                        top: '24px',
                        left: '24px',
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#767676',
                        fontFamily: OG_FONT_FAMILY,
                        display: 'flex',
                    }}
                >
                    Shared by @{sharerHandle}
                </div>
            ) : null}

            <div style={{ display: 'flex', position: 'absolute', top: '180px', left: '156px' }}>
                {coinLogo ? (
                    <Image
                        src={coinLogo}
                        alt="coin"
                        width={128}
                        height={128}
                        style={{
                            background: resolvePerpsMarketIconBackground(activity.coin),
                            borderRadius: '999px',
                        }}
                    />
                ) : (
                    <div
                        style={{
                            width: '128px',
                            height: '128px',
                            borderRadius: '999px',
                            border: '1px solid #000000',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 900,
                            fontFamily: OG_FONT_FAMILY,
                            color: '#171717',
                            fontSize: '40px',
                        }}
                    >
                        {coinName.slice(0, 1)}
                    </div>
                )}
            </div>

            <div
                style={{
                    display: 'flex',
                    position: 'absolute',
                    top: '340px',
                    left: '156px',
                    alignItems: 'center',
                    fontWeight: 900,
                    fontFamily: OG_FONT_FAMILY,
                    color: '#171717',
                    fontSize: '48px',
                    lineHeight: '48px',
                    gap: '14px',
                }}
            >
                <span>{actionLabel}</span>
                <span style={{ color: isLong ? '#429F37' : '#D13438' }}>{directionLabel}</span>
                <span>{coinName}</span>
            </div>

            <div
                style={{
                    display: 'flex',
                    position: 'absolute',
                    top: '410px',
                    left: '156px',
                    fontWeight: 700,
                    fontFamily: OG_FONT_FAMILY,
                    color: '#767676',
                    fontSize: '32px',
                    lineHeight: '32px',
                    gap: '16px',
                }}
            >
                <span>worth {notional}</span>
                <span>at {price ?? '--'}</span>
            </div>

            <div
                style={{
                    display: 'flex',
                    position: 'absolute',
                    top: '498px',
                    left: '78px',
                    gap: '12px',
                    alignItems: 'center',
                    fontWeight: 700,
                    fontFamily: OG_FONT_FAMILY,
                    color: '#171717',
                    fontSize: '40px',
                    lineHeight: '40px',
                }}
            >
                {avatar ? (
                    <Image src={avatar} alt="avatar" width={88} height={88} style={{ borderRadius: '999px' }} />
                ) : null}
                <span>
                    {activity.displayInfo?.fireflyName ||
                        activity.displayInfo?.ensHandle ||
                        formatAddress(walletAddress, 4)}
                </span>
            </div>
        </div>
    );
}

async function createPerpsOpenGraphImageResponse({
    activity,
    sharerHandle,
}: {
    activity: PerpsActivity;
    sharerHandle?: string | null;
}) {
    return new ImageResponse(await PerpsOpenGraphImage({ activity, sharerHandle }), {
        width: 1200,
        height: 630,
        fonts: await getSatoriFonts(['Inter', 'NotoSans']),
        headers: {
            'Cache-Control': CACHE_AGE_INDEFINITE_ON_DISK,
        },
    });
}

const ParamsSchema = z.object({
    txKey: z.string().optional(),
});

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest, context?: NextRequestContext) => {
    const { txKey } = await getParamsWithZodSchema(ParamsSchema, context);
    if (!txKey) return createProxyImageResponse(getDefaultOgImageUrl());

    const activity = await getPerpsDetail(txKey);
    if (!activity) return createProxyImageResponse(getDefaultOgImageUrl());

    const sharerHandle = await getSharerHandle(request.nextUrl.searchParams.get('sid'));

    return createPerpsOpenGraphImageResponse({ activity, sharerHandle });
});
