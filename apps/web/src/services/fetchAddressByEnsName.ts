import { EnsNameSource } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';

import { resolveAddressFromProfile } from '#/helpers/resolveAddressFromProfile.js';
import { searchIdentity } from '#/providers/firefly/endpoint/searchIdentity.js';
import { lookup } from '#/services/ens.js';

const WEB3_BIO_NS_URL = 'https://api.web3.bio/ns';
const RESOLVE_TIMEOUT_MS = 5000;

interface Web3BioNsRecord {
    address?: string | null;
    identity?: string | null;
    platform?: string | null;
}

// web3.bio does not support `.skr`.
type Web3BioNameSource = Exclude<EnsNameSource, EnsNameSource.Skr>;

const WEB3_BIO_PLATFORM_BY_SOURCE: Record<Web3BioNameSource, string> = {
    [EnsNameSource.Eth]: 'ens',
    [EnsNameSource.Base]: 'basenames',
    [EnsNameSource.Linea]: 'linea',
    [EnsNameSource.Bnb]: 'space_id',
    [EnsNameSource.Arb]: 'arbitrum',
    [EnsNameSource.Sns]: 'sns',
};

export function resolveEnsNameSource(name: string): EnsNameSource {
    const normalized = name.toLowerCase();
    if (normalized.endsWith('.base.eth')) return EnsNameSource.Base;
    if (normalized.endsWith('.linea.eth')) return EnsNameSource.Linea;
    if (normalized.endsWith('.bnb')) return EnsNameSource.Bnb;
    if (normalized.endsWith('.arb')) return EnsNameSource.Arb;
    if (normalized.endsWith('.sol')) return EnsNameSource.Sns;
    if (normalized.endsWith('.skr')) return EnsNameSource.Skr;
    return EnsNameSource.Eth;
}

function normalizeResolvedAddress(address?: string | null): string | null {
    if (!address) return null;
    if (isValidAddressEthereum(address)) return address.toLowerCase();
    // Solana addresses are base58 and case-sensitive.
    if (isValidAddressSolana(address)) return address;
    return null;
}

async function searchAddressByEnsName(ensName: string, nameSource: EnsNameSource.Skr) {
    const identitiesData = await searchIdentity(ensName, { web3Platforms: [nameSource] });
    const identity = identitiesData?.data
        ?.flatMap((x) => x.skr || [])
        .find((x) => x.hit && x.handle?.toLowerCase() === ensName.toLowerCase());
    return identity ? resolveAddressFromProfile(identity) : null;
}

async function lookupViaWeb3Bio(domain: string, nameSource: Web3BioNameSource): Promise<string | null> {
    const response = await fetch(`${WEB3_BIO_NS_URL}/${encodeURIComponent(domain)}`, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(RESOLVE_TIMEOUT_MS),
    });

    if (response.status === 404 || response.status === 400) return null;
    if (!response.ok) {
        throw new Error(`web3.bio lookup failed with status ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    const records: Web3BioNsRecord[] = Array.isArray(payload)
        ? payload
        : payload && typeof payload === 'object'
          ? [payload as Web3BioNsRecord]
          : [];

    // The response also lists linked names and accounts, which can have other addresses.
    const platform = WEB3_BIO_PLATFORM_BY_SOURCE[nameSource];
    const record = records.find(
        // web3.bio spells `toly.sol` as `toly.sns`.
        (x) => x.platform === platform && x.identity?.toLowerCase().replace(/\.sns$/u, '.sol') === domain,
    );
    return normalizeResolvedAddress(record?.address);
}

async function lookupWithWeb3BioFallback(
    primaryLookup: () => Promise<string | null>,
    domain: string,
    nameSource: Web3BioNameSource,
): Promise<string | null> {
    let primaryError: unknown;
    try {
        const address = normalizeResolvedAddress(await primaryLookup());
        if (address) return address;
    } catch (error) {
        primaryError = error;
    }

    const fallback = await lookupViaWeb3Bio(domain, nameSource);
    if (fallback) return fallback;
    if (primaryError) throw primaryError;
    return null;
}

/**
 * Resolves a Web3 domain name to its canonical wallet address (lowercased EVM or case-preserving Solana).
 * Throws on transient upstream failures so callers using `'use cache'` never cache outages as not found.
 */
export async function fetchAddressByEnsName(
    ensName: string,
    nameSource: EnsNameSource = resolveEnsNameSource(ensName),
): Promise<string | null> {
    const domain = ensName.trim().toLowerCase();
    if (!domain) return null;

    switch (nameSource) {
        case EnsNameSource.Eth:
            return lookupWithWeb3BioFallback(() => lookup(domain), domain, nameSource);
        case EnsNameSource.Skr:
            return normalizeResolvedAddress(await searchAddressByEnsName(domain, nameSource));
        case EnsNameSource.Base:
        case EnsNameSource.Linea:
        case EnsNameSource.Bnb:
        case EnsNameSource.Arb:
        case EnsNameSource.Sns:
            return lookupViaWeb3Bio(domain, nameSource);
        default:
            safeUnreachable(nameSource);
            return null;
    }
}
