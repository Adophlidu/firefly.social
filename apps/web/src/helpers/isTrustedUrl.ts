import { parseUrl } from '@dimensiondev/utils/parseUrl';
import type { LinkProps } from 'next/link.js';

const trustedHosts = [
    // explorer hosts
    'etherscan.io',
    'ropsten.etherscan.io',
    'rinkeby.etherscan.io',
    'goerli.etherscan.io',
    'kovan.etherscan.io',
    'basescan.org',
    'goerli.basescan.org',
    'bscscan.com',
    'testnet.bscscan.com',
    'polygonscan.com',
    'explorer-mumbai.maticvigil.com',
    'arbiscan.io',
    'rinkeby-explorer.arbitrum.io',
    'optimistic.etherscan.io',
    'blockscout.com',
    'scrollscan.com',
    'celoscan.io',
    'snowtrace.dev',
    'testnet.snowtrace.io',
    'explorer.mainnet.aurora.dev',
    'aurorascan.dev',
    'evm.confluxscan.net',
    'evmtestnet.confluxscan.net',
    'ftmscan.com',
    'www.okx.com',
    'xdcscan.io',
    'www.coinex.net',
    'explorer.syscoin.org',
    'scan.meter.io',
    'explorer.nextsmartchain.com',
    'evmexplorer.velas.com',
    'viewblock.io',
    'www.hecoinfo.com',
    'bobascan.com',
    'explorer.kcc.io',
    'explorer.thetatoken.org',
    'explorer.functionx.io',
    'andromeda-explorer.metis.io',
    'moonbeam.moonscan.io',
    'moonriver.moonscan.io',
    'evm.explorer.canto.io',
    'escan.live',
    'nova-explorer.arbitrum.io',
    'explorer.emerald.oasis.dev',
    'explorer.zora.energy',
    'explorer.zksync.io',
    'explorer.linea.build',
    'explorer.lens.xyz',
    'explorer.solana.com',
    'dexscreener.com',
    'tiktok.com',
    'instagram.com',
    'youtube.com',
    'orb.club',
    'solscan.io',

    // mask community
    'mask.io',
    'mask.notion.site',
    'localhost',
    'rootdata.com',
    't.me',
    'reddit.com',
    'linkedin.com',
    'x3.pro',
    'discord.com',
    'pump.fun',
    'polymarket.com',
    'renaiss.xyz', // Cards: Renaiss Fair verification and the pack marketplace
    'x.com',
    'twitter.com',
    'vxtwitter.com', // third-party twitter url converter
    'farcaster.xyz',

    // articles platforms
    'matters.town',

    /^([\w-]+\.)*firefly\.land$/,
    /^([\w-]+\.)*firefly\.social$/,
    /^([\w-]+\.)*mask\.social$/,
];

// RFC 3986 scheme: a string without one is a relative reference and resolves on our own origin.
const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;

// Schemes that never leave the page or open a site: everything else (data:, blob:, javascript:,
// custom app schemes) goes through the same leave-site confirmation as an unknown http host.
const TRUSTED_NON_HTTP_SCHEMES = ['mailto:', 'tel:'];

// Any trusted host works as the base; only where a relative reference ends up matters.
const RELATIVE_BASE = 'https://firefly.social';

// The URL parser drops leading/trailing C0 controls and spaces, and tab/newline anywhere, so
// ` javascript:` and `java\tscript:` must be recognised as schemes too.
function stripUrlControls(href: string) {
    let start = 0;
    let end = href.length;
    while (start < end && href.charCodeAt(start) <= 0x20) start += 1;

    while (end > start && href.charCodeAt(end - 1) <= 0x20) end -= 1;

    return href.slice(start, end).replace(/[\t\n\r]/g, '');
}

function isTrustedHost(host: string) {
    return trustedHosts.some((trusted) =>
        typeof trusted === 'string' ? host === trusted || host.endsWith(`.${trusted}`) : trusted.test(host),
    );
}

export function isTrustedUrl(href: LinkProps['href']) {
    // Next UrlObject hrefs are always in-app routes
    if (typeof href !== 'string') return true;

    const url = stripUrlControls(href);

    const scheme = url.match(SCHEME_PATTERN)?.[0].toLowerCase();
    if (!scheme) {
        // Resolve like the browser does: `//host`, `/\host` and `\\host` all leave our origin.
        try {
            return isTrustedHost(new URL(url, RELATIVE_BASE).host);
        } catch {
            return false;
        }
    }
    if (TRUSTED_NON_HTTP_SCHEMES.includes(scheme)) return true;
    if (scheme !== 'http:' && scheme !== 'https:') return false;

    const parsed = parseUrl(url, { autoFixProtocol: false });
    return parsed ? isTrustedHost(parsed.host) : false;
}
