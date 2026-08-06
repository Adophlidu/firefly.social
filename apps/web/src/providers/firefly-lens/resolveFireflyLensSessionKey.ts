import type { EnvironmentConfig } from '@lens-protocol/client';

/**
 * Distinct from `resolveLensSessionKey` so the Lens SDK's internal session storage
 * for the Firefly Social Account never shares a key with the user's own Lens client.
 */
export function resolveFireflyLensSessionKey(environment: EnvironmentConfig) {
    return `firefly-lens.${environment.name}.credentials`;
}
