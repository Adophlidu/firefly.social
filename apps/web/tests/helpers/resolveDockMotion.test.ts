import { describe, expect, test } from 'vitest';

import { DOCK_COLLAPSED_SCALE, DOCK_MOTION_MS, resolveDockWindowMotion } from '#/helpers/resolveDockMotion.js';

describe('resolveDockWindowMotion', () => {
    test('expanded: in place, fully opaque, content arriving smoothly', () => {
        const { shell, content } = resolveDockWindowMotion(true);
        expect(shell).toMatchObject({ transform: 'none', opacity: 1 });
        expect(shell.transition).toContain(`${DOCK_MOTION_MS}ms`);
        expect(content).toEqual({ opacity: 1, transition: 'opacity 150ms ease 100ms' });
    });

    test('collapsed: shrinks slightly toward the dock with a non-zero scale so WebKit never suspends iframes', () => {
        const { shell, content } = resolveDockWindowMotion(false);
        expect(DOCK_COLLAPSED_SCALE).toBeGreaterThan(0);
        expect(shell.opacity).toBe(0);
        expect(shell.transform).toContain(`scale(${DOCK_COLLAPSED_SCALE})`);
        expect(shell.transform).not.toContain('scale(0)');
        expect(content).toEqual({ opacity: 0, transition: 'opacity 100ms ease' });
    });
});
