/**
 * Recognise X (Twitter) API errors that mean the app-level credentials are dead
 * rather than the individual user session. After the OAuth1.0a -> OAuth2 client
 * key migration, the old key lost its paid plan, so requests routed through it
 * come back as 403s worded like "Your monthly spend cap has been reached." or
 * "client-not-enrolled". The only fix is for the user to sign in to X again.
 */
const APP_CREDENTIAL_ERROR_PATTERNS = [
    /spend cap/i,
    /usage cap|UsageCapExceeded/i,
    /client-not-enrolled/i,
    /attached to a (?:Twitter )?(?:developer )?(?:App|Project)/i,
    /not enrolled in the (?:Basic|Pro|Enterprise)/i,
];

export function isTwitterAppCredentialError(message: string | null | undefined): boolean {
    if (!message) return false;
    return APP_CREDENTIAL_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}
