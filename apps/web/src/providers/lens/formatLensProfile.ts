import { IMAGE_KIT_AVATAR } from '@dimensiondev/constants/static';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { Account, AccountMention } from '@lens-protocol/client';

import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { formatGroveImage } from '#/helpers/formatGroveImage.js';
import { formatImageUrl } from '#/helpers/formatImageUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import { sanitizeDStorageUrl } from '#/helpers/sanitizeDStorageUrl.js';
import { type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';

function getAvatar(profile: Account, namedTransform = IMAGE_KIT_AVATAR) {
    return formatImageUrl(
        sanitizeDStorageUrl(formatGroveImage(profile.metadata?.picture), undefined, false),
        namedTransform,
    );
}

function formatAccountOperationAbility(result: Account) {
    if (!result.operations) {
        return {
            canFollow: true,
            canUnfollow: true,
        };
    }

    const { canFollow, canUnfollow } = result.operations;

    return {
        canFollow:
            canFollow.__typename === 'AccountFollowOperationValidationPassed' ||
            (canFollow.__typename === 'AccountFollowOperationValidationFailed' && !canFollow.unsatisfiedRules),
        canUnfollow:
            canUnfollow.__typename === 'AccountFollowOperationValidationPassed' ||
            (canUnfollow.__typename === 'AccountFollowOperationValidationFailed' && !canUnfollow.unsatisfiedRules),
    };
}

export function formatLensProfileV3(result: Account): Profile {
    return {
        profileId: result.address,
        profileSource: Source.Lens,
        displayName: result.metadata?.name || result.username?.localName || '',
        // An account without a username is addressed by its address; the display name is not unique.
        handle: result.username?.localName || result.address,
        fullHandle: result.username?.value || '',
        namespace: isCustomLensNamespace(result.username?.namespace) ? result.username.namespace : undefined,
        pfp: getAvatar(result) || getStampAvatarByProfileId(Source.Lens, result.address),
        bio: result.metadata?.bio ?? undefined,
        address: result.address ?? undefined,
        followerCount: 0,
        followingCount: 0,
        status: ProfileStatus.Active,
        verified: true,
        isProUser: 'hasSubscribed' in result ? result.hasSubscribed : false,
        signless: false,
        ownedBy: {
            networkType: NetworkType.Ethereum,
            address: result.owner,
        },
        viewerContext: {
            following: result.operations?.isFollowedByMe,
            followedBy: result.operations?.isFollowingMe,
            muting: result.operations?.isMutedByMe,
            blocking: result.operations?.isBlockedByMe,
        },
        ...formatAccountOperationAbility(result),
        source: Source.Lens,
        website: result.metadata?.attributes?.find((x) => x.key === 'website')?.value,
        location: result.metadata?.attributes?.find((x) => x.key === 'location')?.value,
    };
}

export function formatLensProfileByMention(mention: AccountMention): Profile {
    // `replace.to` is the display text, e.g. `@lens/foo` or `@<namespace name>/foo`
    const fullHandle = mention.replace.to?.replace(/^@/, '') || '';
    const namespace = isCustomLensNamespace(mention.namespace) ? mention.namespace : undefined;
    // the global handle keeps its `lens/` prefix as before; a custom one is reduced to the local name for URLs
    const handle = namespace ? fullHandle.slice(fullHandle.lastIndexOf('/') + 1) : fullHandle;

    return {
        ...createDummyProfile(Source.Lens),
        profileId: mention.account,
        displayName: fullHandle,
        handle,
        fullHandle,
        namespace,
    };
}
