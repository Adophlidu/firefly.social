import type { PerpsAbstractionMode } from '@dimensiondev/perps-core';

export type PerpsAccountModeRequirement =
    | 'loading'
    | 'allowed'
    | 'needs-funding'
    | 'auto-switch'
    | 'needs-confirmation';

export function getPerpsAccountModeRequirement(
    mode: PerpsAbstractionMode,
    isFunded: boolean,
): PerpsAccountModeRequirement {
    if (!mode) return 'loading';
    if (mode === 'UNIFIED_ACCOUNT') return 'allowed';
    if (mode === 'DEFAULT') return isFunded ? 'auto-switch' : 'needs-funding';
    return 'needs-confirmation';
}
