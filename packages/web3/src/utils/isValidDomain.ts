import punycode from 'punycode/';

const { toASCII } = punycode;

const NAME_SERVICE_RE = /\.(eth|bnb|arb)$/;
const WALLET_DOMAIN_RE = /\.(eth|bnb|arb|sol|skr)$/;
const DOMAIN_RE = /^(?:[a-z0-9](?:[-a-z0-9]*[a-z0-9])?\.)+[a-z0-9][-a-z0-9]*[a-z0-9]$/u;
const ENS_SUBDOMAIN_RE = /\[.{64}?\]\.(?:[a-z0-9](?:[-a-z0-9]*[a-z0-9])?\.)+[a-z0-9][-a-z0-9]*[a-z0-9]$/u;

export function isEnsSubdomain(domain: string) {
    if (!domain) return false;
    domain = domain.toLowerCase();
    if (!domain.endsWith('.eth')) return false;
    const ascii = toASCII(domain);
    const result = ENS_SUBDOMAIN_RE.test(ascii);
    return result;
}

function isValidDomainWithPattern(domain: string | undefined, pattern: RegExp) {
    if (!domain) return false;
    domain = domain.toLowerCase();
    if (!pattern.test(domain)) return false;
    const ascii = toASCII(domain);
    const result = DOMAIN_RE.test(ascii);
    if (!result) return isEnsSubdomain(domain);
    return result;
}

export function isValidDomainEthereum(domain?: string) {
    return isValidDomainWithPattern(domain, NAME_SERVICE_RE);
}

/** Validates EVM and Solana Web3 name-service domains (`.eth`, `.bnb`, `.arb`, `.sol`, `.skr`). */
export function isValidWalletDomain(domain?: string) {
    return isValidDomainWithPattern(domain, WALLET_DOMAIN_RE);
}
