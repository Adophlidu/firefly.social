import { ExternalSiteDomain } from '@dimensiondev/enums';
import { matchDomainSuffix } from '@dimensiondev/utils/matchDomainSuffix';
import { parseUrl } from '@dimensiondev/utils/parseUrl';

function parseSiteType(url: string) {
    return Object.values(ExternalSiteDomain).find((domain) => matchDomainSuffix(url, domain));
}

export function getSiteTypeFromUrl(url: string) {
    const siteType = parseSiteType(url);
    if (!siteType) return null;

    const parsedURL = parseUrl(url);
    if (!parsedURL) return null;

    return { siteType, parsedURL };
}
