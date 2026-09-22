import { WatchType } from '@dimensiondev/enums';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import type { SnapshotActivity } from '#/providers/snapshot/type.js';
import type { FireflySnapshotActivity } from '#/providers/types/Firefly.js';

export function formatSnapshotActivityFromFirefly(snapshot: FireflySnapshotActivity): SnapshotActivity {
    const authorId = snapshot.owner;

    return {
        author: {
            id: authorId,
            handle: getEnsNameFromDisplayInfo(snapshot) ?? '',
            avatar: snapshot.displayInfo.avatar ?? '',
            // `followingSources` is the viewer's own follow-relationship to this author, one
            // entry per linked platform they follow them through; a `Wallet` entry whose
            // address matches the author means the viewer already watches this wallet.
            isFollowing:
                snapshot.followingSources?.some(
                    (source) =>
                        source.type === WatchType.Wallet && isSameEthereumAddress(source.walletAddress, authorId),
                ) ?? false,
            isMuted: false,
        },
        isLiked: snapshot.is_like,
        likeCount: snapshot.like_count,
        owner: authorId,
        choice: snapshot.metadata.choice,
        type: snapshot.type,
        id: snapshot.id,
        timestamp: Number.parseInt(snapshot.timestamp, 10) * 1000,
        hash: snapshot.hash,
        related_urls: snapshot.related_urls,
        proposal_id: snapshot.metadata.proposal_id,
        hasBookmarked: snapshot.has_bookmarked,
        fallback_content: {
            title: snapshot.metadata.proposal_title,
            body: snapshot.metadata.proposal_body,
        },
        displayInfo: snapshot.displayInfo,
    };
}
