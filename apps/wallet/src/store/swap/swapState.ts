import { SwapAccessPath } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { atom } from 'jotai';
import { mainnet } from 'viem/chains';

import { isSameSwapChain, isSameSwapToken } from '#/helpers/swap/swapPairPolicy.js';
import { DEFAULT_SWAP_TOKENS, getDefaultSwapToken } from '#/providers/swap/defaultTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';

export const accessPathAtom = atom<SwapAccessPath>(SwapAccessPath.WalletGUI); // Default to Wallet GUI

// External wallet addresses passed from mask.social (for wallet filter default selection)
export const externalEvmAddressAtom = atom<string | null>(null);
export const externalSolanaAddressAtom = atom<string | null>(null);
export const externalEvmIconAtom = atom<string | null>(null);
export const externalEvmNameAtom = atom<string | null>(null);

// Selected wallet address overrides (for wallet filter)
export const selectedPayWalletAtom = atom<string | null>(null);
export const selectedReceiveWalletAtom = atom<string | null>(null);

/** The copied swap this page was opened from: uploaded with the next swap for copy-trade attribution. */
export interface CopyTradeContext {
    hash: string;
    owner: string;
}
export const copyTradeContextAtom = atom<CopyTradeContext | null>(null);

/** Internal swap entry: embedded-only filter + clear external overrides */
export const resetSwapWalletContext = atom(null, (_, set) => {
    set(accessPathAtom, SwapAccessPath.WalletGUI);
    set(externalEvmAddressAtom, null);
    set(externalSolanaAddressAtom, null);
    set(externalEvmIconAtom, null);
    set(externalEvmNameAtom, null);
    set(selectedPayWalletAtom, null);
    set(selectedReceiveWalletAtom, null);
    set(copyTradeContextAtom, null);
});

const defaultPair = DEFAULT_SWAP_TOKENS.find((t) => t.chainId === mainnet.id)!;

// Trading pair state (address + chain are the source of truth; tokens are derived via useResolvedSwapTokens)
export const fromAddressAtom = atom<string | null>(defaultPair.first.contractAddress);
export const toAddressAtom = atom<string | null>(defaultPair.second.contractAddress);
export const fromAmountAtom = atom<string>('');

// The generic token-detail endpoint does not expose stock metadata, so preserve it with the selection.
export const fromStockTokenAtom = atom<SwapToken | null>(null);
export const toStockTokenAtom = atom<SwapToken | null>(null);
export type SwapTokenKind = 'crypto' | 'stock' | 'unknown';
export const fromTokenKindAtom = atom<SwapTokenKind>('crypto');
export const toTokenKindAtom = atom<SwapTokenKind>('crypto');

// Chain selection (default to Ethereum mainnet)
export const fromChainIdAtom = atom<number | null>(mainnet.id);
export const toChainIdAtom = atom<number | null>(mainnet.id);

// Derived atom for cross-chain detection
export const isCrossChainAtom = atom((get) => {
    const from = get(fromChainIdAtom) || mainnet.id;
    const to = get(toChainIdAtom) || mainnet.id;
    return !isSameSwapChain(from, to);
});

// UI state
export type SwapStep = 'input' | 'review' | 'processing';
export const swapStepAtom = atom<SwapStep>('input');

// Action: Swap tokens (flip from/to)
export const swapTokensAtom = atom(null, (get, set) => {
    const fromChain = get(fromChainIdAtom);
    const toChain = get(toChainIdAtom);

    // Resolve chains using the same logic as useResolvedSwapTokens
    const resolvedFromChain = fromChain ?? mainnet.id;
    const resolvedToChain = toChain ?? resolvedFromChain;

    // Resolve addresses using defaults (same as useResolvedSwapTokens)
    const fromDefaults = getDefaultSwapToken(resolvedFromChain);
    const toDefaults = getDefaultSwapToken(resolvedToChain);
    const fromAddr = get(fromAddressAtom) ?? fromDefaults?.first.contractAddress ?? null;
    const toAddr = get(toAddressAtom) ?? toDefaults?.second.contractAddress ?? null;

    const payWallet = get(selectedPayWalletAtom);
    const receiveWallet = get(selectedReceiveWalletAtom);
    const fromStockToken = get(fromStockTokenAtom);
    const toStockToken = get(toStockTokenAtom);
    const fromTokenKind = get(fromTokenKindAtom);
    const toTokenKind = get(toTokenKindAtom);

    set(fromAddressAtom, toAddr);
    set(toAddressAtom, fromAddr);
    set(fromChainIdAtom, resolvedToChain);
    set(toChainIdAtom, resolvedFromChain);
    set(fromStockTokenAtom, toStockToken);
    set(toStockTokenAtom, fromStockToken);
    set(fromTokenKindAtom, toTokenKind);
    set(toTokenKindAtom, fromTokenKind);

    // Safety: if both sides end up being the same token after flip, auto-switch "to"
    if (
        toAddr &&
        fromAddr &&
        isSameSwapToken(
            { chainId: resolvedToChain, address: toAddr },
            { chainId: resolvedFromChain, address: fromAddr },
        )
    ) {
        const counterpart = getCounterpartAddress(resolvedToChain, toAddr);
        if (counterpart) set(toAddressAtom, counterpart);
    }

    set(fromAmountAtom, '');
    set(selectedPayWalletAtom, receiveWallet);
    set(selectedReceiveWalletAtom, payWallet);
});

/** Find the complementary default token address for a given token on a chain */
function getCounterpartAddress(chainId: number, address: string): string | null {
    const defaults = getDefaultSwapToken(chainId);
    if (!defaults) return null;
    if (isSameSwapToken({ chainId, address }, { chainId, address: defaults.first.contractAddress })) {
        return defaults.second.contractAddress;
    }
    if (isSameSwapToken({ chainId, address }, { chainId, address: defaults.second.contractAddress })) {
        return defaults.first.contractAddress;
    }
    return defaults.first.contractAddress;
}

interface SetSwapTokenPayload {
    address: string;
    chainId: number;
    token?: SwapToken;
}

interface HydrateSwapPairPayload {
    from: SetSwapTokenPayload;
    to: SetSwapTokenPayload;
}

function getSelectedStockToken(payload: SetSwapTokenPayload) {
    return payload.token?.isStockToken === true ? payload.token : null;
}

function getSelectedTokenKind(payload: SetSwapTokenPayload): SwapTokenKind {
    if (!payload.token) return 'unknown';
    return payload.token.isStockToken === true ? 'stock' : 'crypto';
}

export const hydrateSwapPairAtom = atom(null, (_, set, payload: HydrateSwapPairPayload) => {
    set(fromAddressAtom, payload.from.address);
    set(fromChainIdAtom, payload.from.chainId);
    set(fromStockTokenAtom, getSelectedStockToken(payload.from));
    set(fromTokenKindAtom, getSelectedTokenKind(payload.from));

    set(toAddressAtom, payload.to.address);
    set(toChainIdAtom, payload.to.chainId);
    set(toStockTokenAtom, getSelectedStockToken(payload.to));
    set(toTokenKindAtom, getSelectedTokenKind(payload.to));

    set(fromAmountAtom, '');
});

/** Set the "from" token with automatic conflict resolution: if it matches "to", switch "to" to the counterpart */
export const setFromTokenAtom = atom(null, (get, set, payload: SetSwapTokenPayload) => {
    const { address, chainId } = payload;
    const selectedStockToken = getSelectedStockToken(payload);
    const selectedTokenKind = getSelectedTokenKind(payload);
    const toStockToken = get(toStockTokenAtom);
    const toChain = get(toChainIdAtom);
    const toAddr = get(toAddressAtom);

    // Stock swaps are same-network. The side the user just selected wins when a selection crosses networks.
    const shouldResetOpposite =
        !isSameSwapChain(chainId, toChain) && (selectedStockToken !== null || toStockToken !== null);
    const oppositeCryptoAddress = shouldResetOpposite ? getCounterpartAddress(chainId, address) : null;
    if (shouldResetOpposite && !oppositeCryptoAddress) return false;

    set(fromAddressAtom, address);
    set(fromChainIdAtom, chainId);
    set(fromStockTokenAtom, selectedStockToken);
    set(fromTokenKindAtom, selectedTokenKind);

    if (shouldResetOpposite) {
        set(toAddressAtom, oppositeCryptoAddress);
        set(toChainIdAtom, chainId);
        set(toStockTokenAtom, null);
        set(toTokenKindAtom, 'crypto');
        if (isSolanaChain(chainId) !== isSolanaChain(toChain)) set(selectedReceiveWalletAtom, null);
        return true;
    }

    if (toChain && toAddr && isSameSwapToken({ address, chainId }, { address: toAddr, chainId: toChain })) {
        const counterpart = getCounterpartAddress(chainId, address);
        if (counterpart) {
            set(toAddressAtom, counterpart);
            set(toStockTokenAtom, null);
            set(toTokenKindAtom, 'crypto');
        }
    }
    return true;
});

/** Set the "to" token with automatic conflict resolution: if it matches "from", switch "from" to the counterpart */
export const setToTokenAtom = atom(null, (get, set, payload: SetSwapTokenPayload) => {
    const { address, chainId } = payload;
    const selectedStockToken = getSelectedStockToken(payload);
    const selectedTokenKind = getSelectedTokenKind(payload);
    const fromStockToken = get(fromStockTokenAtom);
    const fromChain = get(fromChainIdAtom);
    const fromAddr = get(fromAddressAtom);

    // Stock swaps are same-network. The side the user just selected wins when a selection crosses networks.
    const shouldResetOpposite =
        !isSameSwapChain(chainId, fromChain) && (selectedStockToken !== null || fromStockToken !== null);
    const oppositeCryptoAddress = shouldResetOpposite ? getCounterpartAddress(chainId, address) : null;
    if (shouldResetOpposite && !oppositeCryptoAddress) return false;

    set(toAddressAtom, address);
    set(toChainIdAtom, chainId);
    set(toStockTokenAtom, selectedStockToken);
    set(toTokenKindAtom, selectedTokenKind);

    if (shouldResetOpposite) {
        set(fromAddressAtom, oppositeCryptoAddress);
        set(fromChainIdAtom, chainId);
        set(fromStockTokenAtom, null);
        set(fromTokenKindAtom, 'crypto');
        set(fromAmountAtom, '');
        if (isSolanaChain(chainId) !== isSolanaChain(fromChain)) set(selectedPayWalletAtom, null);
        return true;
    }

    if (fromChain && fromAddr && isSameSwapToken({ address, chainId }, { address: fromAddr, chainId: fromChain })) {
        const counterpart = getCounterpartAddress(chainId, address);
        if (counterpart) {
            set(fromAddressAtom, counterpart);
            set(fromStockTokenAtom, null);
            set(fromTokenKindAtom, 'crypto');
            set(fromAmountAtom, '');
        }
    }
    return true;
});
