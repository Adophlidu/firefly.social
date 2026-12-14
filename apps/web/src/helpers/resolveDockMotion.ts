import type { CSSProperties } from 'react';

/**
 * Motion shared by mini-panels docked above the global Floating Dock capsule.
 * Everything transitions via compositor-only `transform` and `opacity` properties.
 *
 * A collapsed shell keeps a non-zero scale (`DOCK_COLLAPSED_SCALE`): iOS WebKit suspends
 * iframes composited at `scale(0)`.
 */
export const DOCK_MOTION_MS = 280;
export const DOCK_COLLAPSED_SCALE = 0.92;

const EXPAND_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const COLLAPSE_EASE = 'ease';

export function resolveDockWindowMotion(isShown: boolean): { shell: CSSProperties; content: CSSProperties } {
    const shell: CSSProperties = isShown
        ? {
              transform: 'none',
              opacity: 1,
              transition: `transform ${DOCK_MOTION_MS}ms ${EXPAND_EASE}, opacity 180ms ease`,
          }
        : {
              transform: `translateY(20px) scale(${DOCK_COLLAPSED_SCALE})`,
              opacity: 0,
              transition: `transform ${DOCK_MOTION_MS}ms ${COLLAPSE_EASE}, opacity 160ms ease`,
          };

    const content: CSSProperties = isShown
        ? { opacity: 1, transition: 'opacity 150ms ease 100ms' }
        : { opacity: 0, transition: 'opacity 100ms ease' };

    return { shell, content };
}
