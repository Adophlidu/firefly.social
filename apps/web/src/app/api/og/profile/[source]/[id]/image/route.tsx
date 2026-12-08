import { SORTED_SOCIAL_ACCOUNT_AVATAR_SOURCE } from '@dimensiondev/constants/computed';
import { CACHE_AGE_INDEFINITE_ON_DISK } from '@dimensiondev/constants/static';
import type { ProfilePageSource, SocialSource } from '@dimensiondev/enums';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { NextRequestContext } from '@dimensiondev/types';
import type { WalletProfiles } from '@dimensiondev/types/firefly';
import { compose } from '@dimensiondev/utils/compose';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { compact, first } from 'lodash-es';
import { ImageResponse } from 'next/og.js';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import { createProxyImageResponse } from '#/helpers/createProxyImageResponse.js';
import { fetchImageAsBase64 } from '#/helpers/fetchAvatarAsBase64.js';
import { getDefaultOgImageUrl } from '#/helpers/getDefaultOgImageUrl.js';
import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { getPublicUrl } from '#/helpers/getPublicUrl.js';
import { getSharerHandle } from '#/helpers/getSharerHandle.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isSocialSource, isWalletSource } from '#/helpers/isSource.js';
import { isWalletDomainSlug, normalizeWalletDomainSlug } from '#/helpers/isWalletDomainSlug.js';
import { OG_FALLBACK_AVATAR, OgImage as Image } from '#/helpers/og/OgImage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { getAllRelatedProfileInfo } from '#/providers/firefly/endpoint/getAllRelatedProfileInfo.js';
import { SourceSchema } from '#/schemas/Source.js';
import { fetchAddressByEnsName } from '#/services/fetchAddressByEnsName.js';
import { getAllRelatedProfilesWithDefault } from '#/services/getAllRelatedProfilesWithDefault.js';
import { getSatoriFonts } from '#/services/getSatoriFonts.js';

const OG_BACKGROUND = getPublicUrl('/image/profile-og-background.png');
const OG_AVATAR_SIZE = 284;
const BASE_FONT_FAMILY = ['Bedstead'];
const CJK_FONT_FAMILY = ['NotoSansSC'];
const CJK_CHARACTER_REGEX = /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/u;

const ColoredBskySVG = getPublicUrl('/svg/bsky-circle.svg');
const BskySVG = getPublicUrl('/svg/bsky-fill.svg');
const ColoredEthSVG = getPublicUrl('/svg/eth-circle.svg');
const ColoredFarcasterSVG = getPublicUrl('/svg/farcaster.svg');
const FarcasterSVG = getPublicUrl('/svg/farcaster-fill.svg');
const ColoredFireflySVG = getPublicUrl('/svg/firefly-circle2.svg');
const ColoredLensSVG = getPublicUrl('/svg/lens.svg');
const LensSVG = getPublicUrl('/svg/lens-fill.svg');
const ColoredSolanaSVG = getPublicUrl('/svg/solana-circle.svg');
const WalletSVG = getPublicUrl('/svg/wallet3.svg');
const ColoredTwitterSVG = getPublicUrl('/svg/x-circle-light.svg');
const TwitterSVG = getPublicUrl('/svg/x-fill.svg');

function resolveSourceIcon(source: ProfilePageSource) {
    return {
        [Source.Farcaster]: FarcasterSVG,
        [Source.Lens]: LensSVG,
        [Source.Twitter]: TwitterSVG,
        [Source.Bsky]: BskySVG,
        [Source.Wallet]: WalletSVG,
        [Source.WalletMix]: WalletSVG,
    }[source];
}

type ColoredSource = NetworkType | SocialSource | Source.Firefly;

function resolveColoredSourceIcon(source: ColoredSource) {
    return {
        [Source.Farcaster]: ColoredFarcasterSVG,
        [Source.Lens]: ColoredLensSVG,
        [Source.Twitter]: ColoredTwitterSVG,
        [Source.Bsky]: ColoredBskySVG,
        [Source.Firefly]: ColoredFireflySVG,
        [NetworkType.Ethereum]: ColoredEthSVG,
        [NetworkType.Solana]: ColoredSolanaSVG,
    }[source];
}

interface ProfileOpenGraphImageProps {
    avatar: string;
    displayName: string;
    source?: ColoredSource;
    sources?: ProfilePageSource[];
    sharerHandle?: string | null;
}

function getFontPreferences(displayName: string): string[] {
    return CJK_CHARACTER_REGEX.test(displayName) ? [...CJK_FONT_FAMILY, ...BASE_FONT_FAMILY] : BASE_FONT_FAMILY;
}

async function ProfileOpenGraphImage({
    avatar,
    displayName,
    sources,
    source,
    sharerHandle,
}: ProfileOpenGraphImageProps) {
    const avatarBase64 = await fetchImageAsBase64(avatar, OG_FALLBACK_AVATAR);
    const displayNameFontFamily = getFontPreferences(displayName);

    return (
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                background: '#fff',
                padding: '25px',
                position: 'relative',
            }}
        >
            <Image
                src={OG_BACKGROUND}
                alt="og-background"
                style={{ position: 'absolute', top: 0, left: 0, width: '1200px', height: '630px', objectFit: 'cover' }}
                width={1200}
                height={630}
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
                        fontFamily: BASE_FONT_FAMILY.join(','),
                        display: 'flex',
                    }}
                >
                    Shared by @{sharerHandle}
                </div>
            ) : null}
            <div
                style={{
                    position: 'absolute',
                    top: '125px',
                    left: '0',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                }}
            >
                <div
                    style={{
                        width: '284px',
                        height: '284px',
                        display: 'flex',
                        position: 'relative',
                    }}
                >
                    <Image
                        src={avatarBase64}
                        alt="og-avatar"
                        style={{
                            width: `${OG_AVATAR_SIZE}px`,
                            height: `${OG_AVATAR_SIZE}px`,
                            borderRadius: '200px',
                            objectFit: 'cover',
                        }}
                        width={OG_AVATAR_SIZE}
                        height={OG_AVATAR_SIZE}
                    />
                    {source ? (
                        <Image
                            src={resolveColoredSourceIcon(source)}
                            alt={source}
                            width={56}
                            height={56}
                            style={{
                                backgroundColor: '#fff',
                                position: 'absolute',
                                bottom: '4px',
                                right: '12px',
                                display: 'flex',
                                border: '2px solid #fff',
                                width: '56px',
                                height: '56px',
                                borderRadius: '100%',
                            }}
                        />
                    ) : null}
                </div>
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'center',
                        width: '750px',
                        paddingTop: '16px',
                        paddingBottom: '16px',
                        alignItems: 'center',
                        color: '#07101B',
                        fontSize: '56px',
                        lineHeight: '56px',
                        height: '88px',
                    }}
                >
                    <div
                        style={{
                            lineClamp: 1,
                            whiteSpace: 'nowrap',
                            wordWrap: 'break-word',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontFamily: displayNameFontFamily.join(','),
                            fontWeight: '700',
                            width: 'auto',
                            maxWidth: '750px',
                        }}
                    >
                        {displayName}
                    </div>
                </div>
                {sources && sources?.length > 1 ? (
                    <div
                        style={{
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        {sources.map((source) => (
                            <Image
                                src={resolveSourceIcon(source)}
                                alt={source}
                                key={source}
                                width={32}
                                height={32}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                }}
                            />
                        ))}
                    </div>
                ) : null}
            </div>
        </div>
    );
}

function walletProfilesToSources(profiles?: WalletProfiles) {
    return profiles
        ? compact([
              profiles.twitterProfiles.length > 0 ? Source.Twitter : null,
              profiles.lensProfilesV3.length > 0 ? Source.Lens : null,
              profiles.farcasterProfiles.length > 0 ? Source.Farcaster : null,
              profiles.bskyProfiles.length > 0 ? Source.Bsky : null,
              profiles.walletProfiles.length > 0 || profiles.solanaWalletProfiles.length > 0 ? Source.Wallet : null,
          ])
        : [];
}

function walletProfilesToAvatar(profiles: WalletProfiles) {
    if (profiles.account?.avatar) {
        if (!profiles.account?.avatar?.includes('stamp.firefly.land')) {
            return profiles.account?.avatar;
        }
    }
    const avatars = compact(
        SORTED_SOCIAL_ACCOUNT_AVATAR_SOURCE.flatMap((source) => {
            switch (source) {
                case Source.Bsky:
                    return profiles.bskyProfiles.map((x) => ({ source: Source.Bsky, id: x.did }));
                case Source.Twitter:
                    return profiles.twitterProfiles.map((x) => ({ source: Source.Twitter, id: x.twitter_id }));
                case Source.Farcaster:
                    return profiles.farcasterProfiles.map((x) => ({ source: Source.Farcaster, id: `${x.id}` }));
                case Source.Lens:
                    return profiles.lensProfilesV3.map((x) => ({ source: Source.Lens, id: x.id }));
                default:
                    safeUnreachable(source);
                    return null;
            }
        }),
    ).map(({ source, id }) => getStampAvatarByProfileId(source, id, OG_AVATAR_SIZE * 2));
    const socialAvatar = first(avatars);
    if (!socialAvatar && profiles.account?.uid)
        return getStampAvatarByProfileId(Source.Firefly, profiles.account.uid, OG_AVATAR_SIZE * 2);
    return socialAvatar;
}

const DOMAIN_OG_CACHE_CONTROL = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600';

async function createProfileOpenGraphImageResponse({
    debug,
    cacheControl = CACHE_AGE_INDEFINITE_ON_DISK,
    ...props
}: ProfileOpenGraphImageProps & {
    debug?: boolean;
    cacheControl?: string;
}) {
    try {
        return new ImageResponse(await ProfileOpenGraphImage(props), {
            width: 1200,
            height: 630,
            debug,
            fonts: await getSatoriFonts(getFontPreferences(props.displayName)),
            headers: {
                'Cache-Control': cacheControl,
                'X-Robots-Tag': 'noindex',
            },
        });
    } catch {
        // Satori/font/avatar failures used to surface as GSC 5xx; share cards keep a fallback.
        return createProxyImageResponse(getDefaultOgImageUrl());
    }
}

const ParamsSchema = z.object({
    id: z.string().optional(),
    source: SourceSchema,
    debug: z.coerce.boolean().default(false),
});

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest, context?: NextRequestContext) => {
    const { id, debug, source } = await getParamsWithZodSchema(ParamsSchema, context);
    if (!id || !source) return createProxyImageResponse(getDefaultOgImageUrl());

    const sharerHandle = await getSharerHandle(request.nextUrl.searchParams.get('sid'));

    if (source === Source.Firefly) {
        const profiles = await getAllRelatedProfileInfo({ uid: id });
        if (!profiles.account) return createProxyImageResponse(getDefaultOgImageUrl());

        const avatar = walletProfilesToAvatar(profiles) ?? OG_FALLBACK_AVATAR;
        return createProfileOpenGraphImageResponse({
            avatar,
            displayName: profiles.account.displayName ?? 'Firefly User',
            source: Source.Firefly,
            sources: walletProfilesToSources(profiles),
            sharerHandle,
            debug,
        });
    }

    if (!isSocialSource(source) && !isWalletSource(source)) {
        return createProxyImageResponse(getDefaultOgImageUrl());
    }

    if (isWalletSource(source)) {
        const isDomainSlug = isWalletDomainSlug(id);
        const normalizedSlug = isDomainSlug ? normalizeWalletDomainSlug(id) : id;
        const resolvedAddress = isDomainSlug ? await runInSafeAsync(() => fetchAddressByEnsName(normalizedSlug)) : id;
        if (!resolvedAddress) return createProxyImageResponse(getDefaultOgImageUrl());

        const networkType = getAddressType(resolvedAddress);
        if (!networkType) return createProxyImageResponse(getDefaultOgImageUrl());

        const profiles = await runInSafeAsync(() => getAllRelatedProfilesWithDefault({ source, id: resolvedAddress }));

        return createProfileOpenGraphImageResponse({
            avatar: getStampAvatarByProfileId(Source.Wallet, resolvedAddress, OG_AVATAR_SIZE * 2),
            displayName: isDomainSlug ? normalizedSlug : formatAddress(resolvedAddress, 4),
            source: networkType,
            sources: walletProfilesToSources(profiles),
            sharerHandle,
            debug,
            cacheControl: isDomainSlug ? DOMAIN_OG_CACHE_CONTROL : CACHE_AGE_INDEFINITE_ON_DISK,
        });
    }

    const identity = { source, id };
    const profiles = await runInSafeAsync(() => getAllRelatedProfilesWithDefault(identity));

    const profile = await runInSafeAsync(() =>
        resolveSocialMediaProvider(source as SocialSource).getProfileByIdOrHandle(id),
    );
    if (!profile) return createProxyImageResponse(getDefaultOgImageUrl());

    return createProfileOpenGraphImageResponse({
        avatar: profile.pfp,
        displayName: profile.displayName,
        source: profile.source,
        sources: walletProfilesToSources(profiles),
        sharerHandle,
        debug,
    });
});
