import { describe, expect, it } from 'vitest';

import { canArmLazily, replayTriggerType } from '#/lazyTippyTrigger.js';

describe('canArmLazily', () => {
    it('waits for hover or focus triggers', () => {
        expect(canArmLazily({})).toBe(true);
        expect(canArmLazily({ trigger: 'mouseenter' })).toBe(true);
        expect(canArmLazily({ trigger: 'mouseenter focusin' })).toBe(true);
    });

    it('mounts at once when another trigger has to be caught', () => {
        expect(canArmLazily({ trigger: 'click' })).toBe(false);
        expect(canArmLazily({ trigger: 'mouseenter focus click' })).toBe(false);
        expect(canArmLazily({ trigger: 'manual' })).toBe(false);
    });

    it('mounts at once when shown from outside', () => {
        expect(canArmLazily({ visible: false })).toBe(false);
        expect(canArmLazily({ showOnCreate: true })).toBe(false);
        expect(canArmLazily({ reference: { current: null } })).toBe(false);
    });
});

describe('replayTriggerType', () => {
    it('replays the hover when the pointer is still on the reference', () => {
        expect(replayTriggerType('mouseenter', { hovering: true, focused: false })).toBe('mouseenter');
        expect(replayTriggerType(undefined, { hovering: true, focused: true })).toBe('mouseenter');
    });

    it('replays focus with the event type tippy listens for', () => {
        expect(replayTriggerType(undefined, { hovering: false, focused: true })).toBe('focus');
        expect(replayTriggerType('mouseenter focusin', { hovering: false, focused: true })).toBe('focusin');
    });

    it('replays nothing once the pointer and focus have left, or for an unlistened trigger', () => {
        expect(replayTriggerType('mouseenter', { hovering: false, focused: false })).toBeNull();
        expect(replayTriggerType('mouseenter', { hovering: false, focused: true })).toBeNull();
    });
});
