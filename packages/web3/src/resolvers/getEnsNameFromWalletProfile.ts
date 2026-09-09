import { NetworkType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

/** A named identity attached to a wallet profile (ENS, Base ENS, SNS, Seeker ID). */
interface WalletProfileIdentityLike {
    handle: string;
    is_primary?: boolean;
}

/**
 * The subset of a wallet profile this resolver reads. Declared structurally so the
 * package stays independent of each app's generated `WalletProfile` type.
 */
export interface WalletProfileEnsFields {
    blockchain: NetworkType;
    primary_ens?: string | null;
    ens?: string[];
    baseEth?: WalletProfileIdentityLike[];
    sns?: WalletProfileIdentityLike[];
    seekerId?: WalletProfileIdentityLike[];
}

/**
 * Get the ENS name from a wallet profile. The priority is as follows:
 * 1. Ethereum:
 *    - primary_ens field
 *    - baseEth entries with is_primary flag
 *    - first entry in ens array
 *    - first entry in baseEth array
 * 2. Solana:
 *    - sns entries with is_primary flag
 *    - seekerId entries with is_primary flag
 *    - first entry in sns array
 *    - first entry in seekerId array
 * @Reference https://mask.atlassian.net/browse/MX-17416
 * @param profile - The wallet profile to extract the ENS name from.
 * @returns The ENS name if found, otherwise undefined.
 */
export function getEnsNameFromWalletProfile(profile: WalletProfileEnsFields) {
    switch (profile.blockchain) {
        case NetworkType.Ethereum: {
            if (profile.primary_ens) return profile.primary_ens;

            const primaryBaseEns = profile.baseEth?.find((ens) => ens.is_primary)?.handle;
            if (primaryBaseEns) return primaryBaseEns;

            const ethEns = profile.ens?.[0];
            if (ethEns) return ethEns;

            return profile.baseEth?.[0]?.handle;
        }
        case NetworkType.Solana: {
            const primarySns = profile.sns?.find((sns) => sns.is_primary)?.handle;
            if (primarySns) return primarySns;

            const primarySkr = profile.seekerId?.find((skr) => skr.is_primary)?.handle;
            if (primarySkr) return primarySkr;

            return profile.sns?.[0]?.handle || profile.seekerId?.[0]?.handle;
        }
        default:
            safeUnreachable(profile.blockchain);
            return;
    }
}
