import { type SocialSource, Source } from '@dimensiondev/enums';
import { regexps } from '@dimensiondev/markup';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { compact, groupBy, uniqBy } from 'lodash-es';

import {
    ENS_REGEXP,
    EXIST_EVM_ADDRESS,
    EXIST_SOLANA_ADDRESS,
    FULL_ENS_REGEXP,
    LENS_HANDLE_REGEXP,
    URL_REGEX,
} from '#/constants/regexp.js';
import { TWITTER_TOKEN_REF_CHAIN_IDS } from '#/helpers/twitterTokenRefChains.js';
import type { DetectAddressResponse } from '#/providers/types/Firefly.js';

type AddressRecord = NonNullable<DetectAddressResponse['data']>['list'][number];

export function isAvailableAddress(x: AddressRecord) {
    if (x.address_type === 'eoa' || x.address_type === 'soa') return true;
    return x.address_type === 'contract' && (x.contract_type === 'ERC20' || x.contract_type === 'token');
}

const hosts = [
    /firefly\.social/,
    /firefly\.mask\.social/,
    /(warpcast\.com|farcaster\.xyz)/,
    /snapshot\.(box|org|page)/,
    /(staging|canary|beta|alpha)\.firefly\.social/,
    /firefly-mask.*-dimension-dev\.vercel\.app/,
    /mask\.io/, // encrypted post payload
];

function shouldIgnoreLink(link: string) {
    const url = parseUrl(link);
    if (!url) return false;
    const match = hosts.some((re) => re.test(url.host));
    if (match) return true;
    const isTako = isTakoPost(link);
    if (isTako) return true;
    return /^\/post\/farcaster\/0x[a-fA-F0-9]{40}/.test(url.pathname);
}

function isTakoPost(link: string) {
    const url = parseUrl(link);
    if (!url) return false;
    if ((url.host === 'takocast.xyz' || url.host === 'app.tako.so') && /\/cast\/?/.test(url.pathname)) {
        const id = url.searchParams.get('id');
        if (!id) return false;
        return /^0x[a-fA-F0-9]{40}/.test(id);
    }
    return false;
}

const { TWITTER_TOKEN_REF_REGEX } = regexps;

export interface TwitterTokenRef {
    address: string;
    chainId: number;
}

/**
 * Collect Twitter `chain:address` smart tags from post text, removing them from it.
 * Applies the markup pass's leading-boundary rule (whitespace before the slug), so a tag
 * the body would NOT render as a `$SYMBOL` token (e.g. CJK-adjacent) keeps its bare address.
 */
function takeTwitterTokenRefs(content: string): { stripped: string; tokenRefs: TwitterTokenRef[] } {
    const tokenRefs: TwitterTokenRef[] = [];
    const stripped = content.replace(TWITTER_TOKEN_REF_REGEX, (match, offset: number) => {
        if (offset !== 0 && !/\s/.test(content[offset - 1] ?? '')) return match;
        const at = match.indexOf(':');
        const chainId = TWITTER_TOKEN_REF_CHAIN_IDS[match.slice(0, at)];
        const address = match.slice(at + 1);
        // `<coin>:native` has no contract address to embed.
        if (chainId && address !== 'native') tokenRefs.push({ address, chainId });
        return '';
    });
    return { stripped, tokenRefs };
}

/** Extract links, addresses, token refs and domains */
export function extractEmbedResources(
    postRawContent: string | undefined,
    oembedUrl: string | undefined,
    source?: SocialSource | null,
) {
    if (!postRawContent) return { ignoredLinks: [], links: [], addresses: [], tokenRefs: [], domains: [] };
    const links = uniqBy(
        compact([...(postRawContent.match(URL_REGEX) || []).map((x) => x.trim()), oembedUrl]).filter(
            (x) => !FULL_ENS_REGEXP.test(x) && !LENS_HANDLE_REGEXP.test(x),
        ),
        (x) => x.toLowerCase(),
    );
    const { ignored = [], keep = [] } = groupBy(links, (link) => {
        return shouldIgnoreLink(link) ? 'ignored' : 'keep';
    });

    // A Twitter `chain:address` smart tag renders as a `$SYMBOL` token tag in the body, so the
    // address inside it is not a standalone wallet reference. Take those occurrences out of
    // the address scan; an address keeps its wallet card only when it also appears outside
    // a tag, and each tag becomes a token card instead.
    const { stripped, tokenRefs: matchedTokenRefs } =
        source === Source.Twitter ? takeTwitterTokenRefs(postRawContent) : { stripped: postRawContent, tokenRefs: [] };
    const tokenRefs = uniqBy(matchedTokenRefs, (x) => x.address.toLowerCase());
    const evmAddresses = stripped.match(EXIST_EVM_ADDRESS) || [];
    const solanaAddresses = stripped.match(EXIST_SOLANA_ADDRESS) || [];
    const addresses = compact(
        uniqBy(
            [...evmAddresses, ...solanaAddresses].map((x) => x.trim()),
            (x) => x.toLowerCase(),
        ),
    );

    const domains = uniqBy(
        Array.from(postRawContent.match(ENS_REGEXP) || [], (x) => x.trim()),
        (x) => x.toLowerCase(),
    );

    return { addresses, domains, ignoredLinks: ignored, links: keep, tokenRefs };
}
