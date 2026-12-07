import { beforeEach, describe, expect, it } from 'vitest';

import {
    cancelTimelineSwitch,
    consumeLandedTimelineSwitch,
    isTimelineSwitchPending,
    landTimelineSwitch,
    markTimelineSwitch,
} from '#/helpers/timelineSwitchIntent.js';

describe('timelineSwitchIntent', () => {
    beforeEach(() => {
        cancelTimelineSwitch();
    });

    it('lands the route change that follows a tab click, once', () => {
        markTimelineSwitch('/trades');
        expect(isTimelineSwitchPending()).toBe(true);
        expect(landTimelineSwitch('/trades')).toBe(true);
        expect(isTimelineSwitchPending()).toBe(false);
        expect(consumeLandedTimelineSwitch()).toBe(true);
        expect(consumeLandedTimelineSwitch()).toBe(false);
    });

    it('ignores a route change nobody marked', () => {
        expect(landTimelineSwitch('/trades')).toBe(false);
        expect(consumeLandedTimelineSwitch()).toBe(false);
    });

    it('does not hand a click that has not landed to the timeline on screen', () => {
        markTimelineSwitch('/trades');
        expect(consumeLandedTimelineSwitch()).toBe(false);
        expect(landTimelineSwitch('/trades')).toBe(true);
    });

    it('ends the switch when the route changes to somewhere else', () => {
        markTimelineSwitch('/trades');
        // A photo opened over the feed before the timeline arrived.
        expect(landTimelineSwitch('/post/farcaster/1/photos/1')).toBe(false);
        expect(landTimelineSwitch('/trades')).toBe(false);
        expect(consumeLandedTimelineSwitch()).toBe(false);
    });

    it('ends a landed switch on the next route change', () => {
        markTimelineSwitch('/trades');
        landTimelineSwitch('/trades');
        expect(landTimelineSwitch('/posts')).toBe(false);
        expect(consumeLandedTimelineSwitch()).toBe(false);
    });

    it('drops a cancelled click', () => {
        markTimelineSwitch('/trades');
        cancelTimelineSwitch();
        expect(isTimelineSwitchPending()).toBe(false);
        expect(landTimelineSwitch('/trades')).toBe(false);
    });

    it('drops a click whose navigation never arrived', () => {
        markTimelineSwitch('/trades', 1_000);
        expect(isTimelineSwitchPending(1_000 + 30_001)).toBe(false);
        expect(landTimelineSwitch('/trades', 1_000 + 30_001)).toBe(false);
        expect(consumeLandedTimelineSwitch()).toBe(false);
    });
});
