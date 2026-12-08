/**
 * Below `md`, stretch a control's hit area with a centred `::after` without changing what it looks like.
 * `true` makes it at least 44×44 (the mobile recommendation); `'compact'` at least 32×32, for dense rows
 * such as the composer toolbar, where 44px areas would overlap the neighbouring controls.
 *
 * The control becomes `position: relative` below `md`, so do not use it on an absolutely positioned control.
 */
export type TouchTarget = boolean | 'compact';

const BASE =
    "max-md:relative max-md:after:absolute max-md:after:left-1/2 max-md:after:top-1/2 max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2 max-md:after:content-['']";

const COMFORTABLE = `${BASE} max-md:after:size-[max(100%,44px)]`;
const COMPACT = `${BASE} max-md:after:size-[max(100%,32px)]`;

export function touchTargetClassName(touchTarget: TouchTarget | undefined) {
    if (!touchTarget) return undefined;
    return touchTarget === 'compact' ? COMPACT : COMFORTABLE;
}
