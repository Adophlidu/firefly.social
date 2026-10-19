import { type SocialSource, Source } from '@dimensiondev/enums';

/**
 * The canonical entity patterns for the `detectEntities` pass. Purpose-built for
 * the scan: all global (`g`), no capture groups, and leading boundaries are
 * checked in code rather than baked into the pattern.
 *
 * These are deliberately distinct from apps/web/src/constants/regexp.ts, whose
 * copies serve `.test()` validation, whole-string matching, and `linkifyRegex`
 * (which needs capture groups) — not a scan. Do not try to merge the two.
 */

/** t.co short link — matched before the generic URL pattern. */
export const TCO_URL_REGEX = /(?:https?:\/\/)?t\.co\/[a-zA-Z0-9]+/g;

export const URL_REGEX =
    /(https?:\/\/)?[a-zA-Z0-9]+([-.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}(:[0-9]{1,5})?([/?](?:[^ \n,)>]+|,[^ \n)>]+|\)[^ \n,)>]+)*)?/gi;

/** Scanning email pattern (the apps/web EMAIL_REGEX is `$`-anchored for whole-string tests). */
export const EMAIL_REGEX = /[^\s"(),:;<>@[\]/]+@(?:[\dA-Za-z-]+\.)+[A-Za-z]{2,}/g;

/** `$SYMBOL` — leading boundary is consumed by the pass, not the pattern. */
export const CASHTAG_REGEX = /\$(?:[a-zA-Z0-9]|\p{Script=Han})+/gu;

export const EVM_ADDRESS_REGEX = /0x[a-fA-F0-9]{40}/g;
export const SOLANA_ADDRESS_REGEX = /[1-9A-HJ-NP-Za-km-z]{32,44}/g;

/**
 * Twitter smart-tag token references — `<chain>:<address>` (`robinhood:0x…`, `solana:<base58>`)
 * and `<coin>:native` for a chain's native coin (`near:native`). Enumerated empirically from
 * the FinanceSearchTags typeahead and CreateTweet smarttag entities (their web bundles ship
 * no chain list): contract tags exist only on solana/ethereum/base/robinhood (a multi-chain
 * token like USDC lists only those), native tags also on bitcoin/the-open-network/near/
 * dogecoin/optimism/avalanche-2. Extend as Twitter adds chains.
 */
export const TWITTER_TOKEN_REF_REGEX =
    /(?:solana|ethereum|base|robinhood):(?:0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})|(?:bitcoin|the-open-network|solana|ethereum|base|near|dogecoin|optimism|avalanche-2):native/g;

/** `/channel-name` — leading boundary consumed by the pass. */
export const CHANNEL_REGEX = /\/[a-z0-9][a-z0-9-]*/g;

const DEFAULT_HASHTAG_REGEX = /#(?![0-9]+(?:\s|$))(?=[^\s#]*[a-zA-Z])[\p{L}\p{N}_-]+/gu;
const TWITTER_HASHTAG_REGEX = /#(?![0-9]+(?:\s|$))(?=[^\s#]*[a-zA-Z])[\p{L}\p{N}_]+/gu;

export function hashtagRegex(source: SocialSource | null): RegExp {
    return source === Source.Twitter ? new RegExp(TWITTER_HASHTAG_REGEX) : new RegExp(DEFAULT_HASHTAG_REGEX);
}

const DEFAULT_MENTION_REGEX = /@[\w-]+(?:(?:\.[\w-]+)+|(?:\/[\w-]+)+|\.?)/g;
const TWITTER_MENTION_REGEX = /@[A-Za-z0-9_]{1,15}/g;
const BSKY_MENTION_REGEX = /@[a-zA-Z0-9.-]+/g;
const LENS_MENTION_REGEX =
    /@(?:lens\/[^\s/@]+|[^\s/@]+\.lens|[A-Za-z0-9_-]{3,26}(?=$|[\s,;:!?)}\]]|(?:\.(?=$|[\s,;:!?)}\]]))))/gi;
const FARCASTER_MENTION_REGEX = /@(?:(?:[a-zA-Z0-9_-]{1,256}\.)+eth|[^\s()@:%+~#?&=,!?'.]+)/g;

export function mentionRegex(source: SocialSource | null): RegExp {
    switch (source) {
        case Source.Twitter:
            return new RegExp(TWITTER_MENTION_REGEX);
        case Source.Bsky:
            return new RegExp(BSKY_MENTION_REGEX);
        case Source.Lens:
            return new RegExp(LENS_MENTION_REGEX);
        case Source.Farcaster:
            return new RegExp(FARCASTER_MENTION_REGEX);
        default:
            return new RegExp(DEFAULT_MENTION_REGEX);
    }
}
