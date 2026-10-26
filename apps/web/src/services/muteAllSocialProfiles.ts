import { SessionType, Source, SourceInURL } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { resolveSourceInUrlForApi } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { partition } from 'lodash-es';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { bskySocialMediaProvider } from '#/providers/bsky/SocialMedia.js';
import { farcasterSocialMediaProvider } from '#/providers/farcaster/SocialMedia.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import { fetchLensAccountsByUsernames } from '#/providers/lens/lensProfileApi.js';
import { lensSocialMediaProvider } from '#/providers/lens/SocialMedia.js';
import { twitterSocialMediaProxy } from '#/providers/twitter/SocialMedia.js';
import type { Provider } from '#/providers/types/SocialMedia.js';

interface MuteTarget {
    snsId: string;
    snsPlatform: SourceInURL;
    mute: () => Promise<boolean>;
}

async function muteTargets(targets: MuteTarget[]) {
    const settled = await Promise.allSettled(
        targets.map(async (target) => {
            const muted = await target.mute();
            if (!muted) throw new Error(`Failed to mute ${target.snsPlatform} profile ${target.snsId}`);
            return { snsId: target.snsId, snsPlatform: target.snsPlatform };
        }),
    );

    return {
        muted: settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])),
        errors: settled.flatMap((result) => (result.status === 'rejected' ? [result.reason] : [])),
    };
}

export async function muteAllSocialProfiles(identity: FireflyIdentity) {
    const twitterSession = getSessionFromStorage(SessionType.Twitter);
    const lensSession = getSessionFromStorage(SessionType.Lens);
    const bskySession = getSessionFromStorage(SessionType.Bsky);

    const results = [{ snsId: identity.id, snsPlatform: resolveSourceInUrlForApi(identity.source) }];
    const socialProfiles = await getAllPlatformProfileByIdentity(identity, false);
    const errors: unknown[] = [];

    async function collect(targets: MuteTarget[]) {
        const settled = await muteTargets(targets);
        results.push(...settled.muted);
        errors.push(...settled.errors);
    }

    if (twitterSession) {
        const twitterProfiles = socialProfiles.filter((profile) => profile.identity.source === Source.Twitter);
        await collect(
            twitterProfiles.map((profile) => ({
                snsId: profile.identity.id,
                snsPlatform: SourceInURL.Twitter,
                mute: () => twitterSocialMediaProxy.muteProfile(profile.identity.id),
            })),
        );
    }

    if (lensSession) {
        const lensIds = socialProfiles
            .filter((profile) => profile.identity.source === Source.Lens)
            .map((profile) => profile.identity.id);
        // custom-namespace accounts are identified by address (see resolveFireflyLensProfileId)
        const [lensAddresses, lensNames] = partition(lensIds, (id) => isValidAddressEthereum(id));
        if (lensIds.length) {
            try {
                const lensAccounts = (
                    await Promise.all([
                        lensNames.length
                            ? fetchLensAccountsByUsernames({
                                  usernames: lensNames.map((name) => ({ localName: name })),
                              })
                            : [],
                        lensAddresses.length ? fetchLensAccountsByUsernames({ addresses: lensAddresses }) : [],
                    ])
                ).flat();
                const unmutedAccounts = lensAccounts.filter((account) => !account.operations?.isMutedByMe);
                await collect(
                    unmutedAccounts.map((account) => ({
                        snsId: account.address,
                        snsPlatform: SourceInURL.Lens,
                        mute: () => lensSocialMediaProvider.muteProfile(account.address),
                    })),
                );
            } catch (error) {
                errors.push(error);
            }
        }
    }

    if (bskySession) {
        const bskyProfiles = socialProfiles.filter((profile) => profile.identity.source === Source.Bsky);
        await collect(
            bskyProfiles.map((profile) => ({
                snsId: profile.identity.id,
                snsPlatform: SourceInURL.Bsky,
                mute: () => bskySocialMediaProvider.muteProfile(profile.identity.id),
            })),
        );
    }

    const farcasterProfiles = socialProfiles.filter((profile) => profile.identity.source === Source.Farcaster);
    const farcasterMuteProvider = farcasterSocialMediaProvider as Provider;
    const farcasterMuteAction = farcasterMuteProvider.muteProfile ?? farcasterMuteProvider.blockProfile;
    if (farcasterProfiles.length && farcasterMuteAction) {
        await collect(
            farcasterProfiles.map((profile) => ({
                snsId: profile.identity.id,
                snsPlatform: SourceInURL.Farcaster,
                mute: () => farcasterMuteAction(profile.identity.id),
            })),
        );
    }

    const wallets = socialProfiles.filter((profile) => profile.identity.source === Source.Wallet);
    if (wallets.length) {
        await collect(
            wallets.map((profile) => ({
                snsId: profile.identity.id,
                snsPlatform: SourceInURL.Wallet,
                mute: () => fireflyWalletProvider.blockWallet(profile.identity.id),
            })),
        );
    }

    if (errors.length) {
        throw new AggregateError(errors, 'Failed to mute all social profiles');
    }

    return results;
}
