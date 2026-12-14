import { formatUsd } from '@dimensiondev/renaiss/formatUsdCents';
import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import {
    type CardsHistoryKind,
    getCardsHistoryAmount,
    getCardsHistoryCard,
    getCardsHistoryKind,
    getCardsHistoryRowKey,
} from '@dimensiondev/renaiss/getCardsHistoryKind';
import { getPackImageCandidates } from '@dimensiondev/renaiss/getPackRenderUrl';
import type { CardPack, RenaissActivity } from '@dimensiondev/renaiss/types';
import { runInSafe } from '@dimensiondev/utils/runInSafe';
import { getChainName } from '@dimensiondev/web3/chains/getChainName';
import { getBlockExplorersURL } from '@dimensiondev/web3/utils/getBlockExplorersURL';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';

export interface CardsHistoryRowData {
    key: string;
    kind: CardsHistoryKind;
    imageUrl: string | null;
    /** The card's name; `null` when the row carries no card. */
    cardName: string | null;
    /** The card's set (series) when the activity carries it; shown above the name like the collection cell. */
    seriesName: string | null;
    /** The pack a Gacha row spent on; `null` for the other kinds. */
    packName: string | null;
    /** `-$28` (Gacha) / `+$47` (Buy Back); `null` for Pull rows and rows without an amount. */
    amount: { sign: 1 | -1; text: string } | null;
    /** Milliseconds; `null` when the timestamp is unusable. */
    time: number | null;
    txHash: string | null;
    /** A Deposit / Withdraw row: who sent or received the cash, and where a bridged withdrawal landed. */
    funding: CardsHistoryFunding | null;
}

export interface CardsHistoryFunding {
    /** The sender of a deposit or the recipient of a withdrawal; `null` when it is the user's Tokens account. */
    counterparty: string | null;
    /** The chain a withdrawal was bridged to, when it left the account's chain. */
    targetChainName: string | null;
}

/** The pack a Gacha row names, by its on-chain id (lower-cased); the feed sends only the id. */
export type CardsHistoryPackLookup = ReadonlyMap<string, CardsHistoryPack>;

type CardsHistoryPack = Pick<
    CardPack,
    'name' | 'onChainPackId' | 'packBannerVideoUrl' | 'gachaMachineVideoUrl' | 'gachaRippingPackAnimationVideoUrl'
>;

export function toCardsHistoryPackLookup(packs: readonly CardsHistoryPack[]): CardsHistoryPackLookup {
    return new Map(packs.map((pack) => [pack.onChainPackId.toLowerCase(), pack]));
}

function toCardsHistoryFunding(
    activity: RenaissActivity,
    tokensAddress: string | null | undefined,
): CardsHistoryFunding | null {
    const funding = activity.depositWithdraw;
    if (!funding) return null;
    const counterparty = funding.target_address || null;
    const targetChainId = funding.target_chain_id;
    return {
        counterparty: counterparty && isSameAddress(counterparty, tokensAddress ?? undefined) ? null : counterparty,
        targetChainName:
            targetChainId && targetChainId !== funding.chain_id
                ? (runInSafe(() => getChainName(targetChainId)) ?? null)
                : null,
    };
}

function formatSignedUsd(amount: ReturnType<typeof getCardsHistoryAmount>) {
    return amount ? { sign: amount.sign, text: `${amount.sign < 0 ? '-' : '+'}${formatUsd(amount.usd)}` } : null;
}

/**
 * What a Cards History row shows for an activity; `null` for the types the tab hides. A Gacha row
 * names its pack and, without a card image, shows the pack's, both from `packs` when the feed
 * sends only the on-chain pack id. A Deposit / Withdraw row carries no card; `tokensAddress` (the
 * user's embedded EVM wallet) names the Tokens account as its counterparty.
 */
export function toCardsHistoryRow(
    activity: RenaissActivity,
    packs?: CardsHistoryPackLookup,
    tokensAddress?: string | null,
): CardsHistoryRowData | null {
    const kind = getCardsHistoryKind(activity);
    if (!kind) return null;

    const amount = getCardsHistoryAmount(activity);
    const seconds = Number(activity.timestamp);
    const time = Number.isFinite(seconds) && seconds > 0 ? seconds * 1_000 : null;
    if (kind === 'deposit' || kind === 'withdraw') {
        return {
            key: getCardsHistoryRowKey(activity),
            kind,
            imageUrl: null,
            cardName: null,
            seriesName: null,
            packName: null,
            amount: formatSignedUsd(amount),
            time,
            txHash: activity.txHash || null,
            funding: toCardsHistoryFunding(activity, tokensAddress),
        };
    }

    const card = getCardsHistoryCard(activity);
    const pack = kind === 'gacha' && activity.packId ? packs?.get(activity.packId.toLowerCase()) : undefined;
    // Gacha rows carry the pack in `item` when the backend fills it; the other rows carry the card there.
    const itemPackName = kind === 'gacha' ? (activity.item?.name ?? activity.item?.title ?? null) : null;
    const fullName = kind === 'gacha' ? activity.card?.name || activity.collectibles?.[0]?.name || null : card.name;
    // The design's two lines: the series above the short card name (`#90 Starly`).
    const split = fullName ? splitCardName(fullName, card.setName) : null;

    return {
        key: getCardsHistoryRowKey(activity),
        kind,
        imageUrl: card.imageUrl ?? (pack ? (getPackImageCandidates(pack)[0] ?? null) : null),
        cardName: split?.title ?? null,
        seriesName: split ? split.series : card.setName,
        packName: kind === 'gacha' ? (pack?.name ?? itemPackName) : null,
        amount: formatSignedUsd(amount),
        time,
        txHash: activity.txHash || null,
        funding: null,
    };
}

/**
 * The explorer page of a Cards transaction: the wallet's own explorer table for the account chain
 * (BscScan on 56), otherwise the origin of `funding.explorerUrl` (testnet BscScan on 97). `null`
 * without a hash or an explorer.
 */
export function getCardsExplorerTxUrl(
    hash: string | null | undefined,
    chainId: number | null | undefined,
    explorerUrl: string | null | undefined,
): string | null {
    if (!hash) return null;
    const known = chainId ? runInSafe(() => getBlockExplorersURL(chainId, hash, 'tx')) : undefined;
    if (known) return known;
    if (!explorerUrl) return null;
    const origin = runInSafe(() => new URL(explorerUrl).origin);
    return origin && origin !== 'null' ? `${origin}/tx/${hash}` : null;
}
