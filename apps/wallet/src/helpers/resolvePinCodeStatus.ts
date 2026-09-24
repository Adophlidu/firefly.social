export interface PinCodeStatus {
    enable: boolean;
    is_set_pin_code: boolean;
}

/**
 * Fail-closed resolution of the PIN-code status: a fresh fetch wins, otherwise
 * the last status this session saw; when neither exists the caller must refuse
 * to sign rather than assume the PIN is disabled.
 */
export function resolvePinCodeStatus(
    fetched: PinCodeStatus | undefined,
    lastKnown: PinCodeStatus | undefined,
): PinCodeStatus | null {
    if (fetched) return fetched;
    if (lastKnown) return lastKnown;
    return null;
}
