import { Source } from '@dimensiondev/enums';

import { matchesInternalLensHandle } from '#/helpers/resolveInternalLensHandle.js';

/**
 * True when `profile` is the Lens account Firefly created for a Firefly user (`ff-<uid>`, ADR 0003).
 * Its name and avatar mirror the Firefly profile, and its own follow graph is usually empty, so the UI
 * presents it as that Firefly profile.
 */
export function isFireflyLensProfile(profile: { source: string; handle?: string | null }): boolean {
    return profile.source === Source.Lens && matchesInternalLensHandle(profile.handle);
}

/**
 * The Firefly uid baked into a Firefly-created Lens handle (`ff-<uid>`, `ff1-<uid>` … on collision).
 * It was the uid at creation time and can diverge after a uid change (FW-8165), so callers confirm it
 * against the Firefly account before trusting it.
 */
export function getFireflyLensProfileUid(profile: { source: string; handle?: string | null }): string | null {
    if (!isFireflyLensProfile(profile)) return null;
    return profile.handle?.match(/ff[1-9]?-(\d{9,})/i)?.[1] ?? null;
}
