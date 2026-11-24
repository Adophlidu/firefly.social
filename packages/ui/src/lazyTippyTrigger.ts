import type { TippyProps } from '@tippyjs/react';

const LAZY_TRIGGERS = new Set(['mouseenter', 'focus', 'focusin']);

function triggerTypes(trigger: string | undefined) {
    return (trigger ?? 'mouseenter focus').split(/\s+/).filter(Boolean);
}

/** Only hover/focus-triggered, uncontrolled tippies can wait for the first interaction. */
export function canArmLazily(props: Omit<TippyProps, 'children'>) {
    if (props.visible !== undefined || props.reference || props.singleton || props.showOnCreate) return false;
    const types = triggerTypes(props.trigger);
    return types.length > 0 && types.every((type) => LAZY_TRIGGERS.has(type));
}

/** The trigger event to replay on a freshly created instance, given where the pointer and focus are. */
export function replayTriggerType(
    trigger: string | undefined,
    { hovering, focused }: { hovering: boolean; focused: boolean },
): 'mouseenter' | 'focus' | 'focusin' | null {
    const types = triggerTypes(trigger);
    if (hovering && types.includes('mouseenter')) return 'mouseenter';
    if (focused && types.includes('focusin')) return 'focusin';
    if (focused && types.includes('focus')) return 'focus';
    return null;
}
