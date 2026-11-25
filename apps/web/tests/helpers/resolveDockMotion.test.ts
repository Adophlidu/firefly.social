import { describe, expect, test } from 'vitest';

import {
    DOCK_HANDOFF_MS,
    DOCK_MOTION_MS,
    resolveDockCollapsedTransform,
    resolveDockLauncherMotion,
    resolveDockWindowMotion,
} from '#/helpers/resolveDockMotion.js';

const launcherTarget = { type: 'launcher', panelOffset: 397, right: 0, bottom: 68 } as const;

describe('resolveDockCollapsedTransform', () => {
    test('shrinks the whole shell inside the launcher and centers it there', () => {
        expect(resolveDockCollapsedTransform(launcherTarget)).toBe(
            `translate(${397 - (24 - (385 * 48) / 600 / 2)}px, calc(min(600px, 100dvh - 32px) * ${48 / 600 / 2} - 92px - var(--mobile-bottom-bar-height, 0px))) scale(${48 / 600})`,
        );
    });

    test("takes another shell height, e.g. the wallet drawer's", () => {
        expect(resolveDockCollapsedTransform({ ...launcherTarget, panelHeight: '600px' })).toContain('calc(600px * ');
    });
});

describe('resolveDockWindowMotion', () => {
    test('expanded: in place, fading in over the first frames, content arriving last', () => {
        const { shell, content } = resolveDockWindowMotion(true, launcherTarget);
        expect(shell).toMatchObject({ transform: 'none', opacity: 1 });
        expect(shell.transition).toBe(`transform ${DOCK_MOTION_MS}ms ease, opacity ${DOCK_HANDOFF_MS}ms ease`);
        expect(content).toEqual({ opacity: 1, transition: 'opacity 150ms ease 150ms' });
    });

    test('collapsed into a launcher: shrunk onto it, fading out only over the last frames', () => {
        const { shell, content } = resolveDockWindowMotion(false, launcherTarget);
        expect(shell).toMatchObject({ transform: resolveDockCollapsedTransform(launcherTarget), opacity: 0 });
        expect(shell.transition).toBe(
            `transform ${DOCK_MOTION_MS}ms ease, opacity ${DOCK_HANDOFF_MS}ms ease ${DOCK_MOTION_MS - DOCK_HANDOFF_MS}ms`,
        );
        expect(content).toEqual({ opacity: 0, transition: 'opacity 100ms ease' });
    });

    test('without a launcher: slides below the bottom edge, never fading the shell', () => {
        const { shell } = resolveDockWindowMotion(false, { type: 'slide' });
        expect(shell).toMatchObject({ transform: 'translateY(100%)', opacity: 1 });
    });
});

describe('resolveDockLauncherMotion', () => {
    test('moves its slot by transform', () => {
        expect(resolveDockLauncherMotion(397, 16, true).slot.transform).toBe('translate(-397px, -16px)');
    });

    test('comes back as its window lands, hands over at once', () => {
        expect(resolveDockLauncherMotion(0, 68, true).button).toEqual({
            opacity: 1,
            transition: `opacity ${DOCK_HANDOFF_MS}ms ease ${DOCK_MOTION_MS - DOCK_HANDOFF_MS}ms`,
        });
        expect(resolveDockLauncherMotion(0, 68, false).button).toEqual({
            opacity: 0,
            transition: `opacity ${DOCK_HANDOFF_MS}ms ease`,
        });
    });
});
