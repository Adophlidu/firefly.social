import { pick } from 'lodash-es';
import { create } from 'zustand';

import { isEmptyPost } from '#/helpers/isEmptyPost.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import { type ComposeBaseState, useComposeStateStore } from '#/store/useComposeStore.js';

/** The compose modal's owner id; inline composers use `inline:<id>`. */
export const COMPOSE_MODAL_OWNER = 'modal';

const BASE_KEYS = [
    'type',
    'sealedSource',
    'posts',
    'disabledSources',
    'cursor',
    'currentDraftId',
    'focused',
    'isFailedSchedulePost',
    'isBusy',
    'showMediaAlert',
    'lockThread',
] as const satisfies ReadonlyArray<keyof ComposeBaseState>;

interface ParkedSession {
    compose: ComposeBaseState;
    scheduleTime?: Date;
    disableSchedule: boolean;
}

interface ComposeSessionState {
    /** Which composer the singleton compose stores currently belong to. */
    owner: string | null;
    /** Unsent content of composers that lost the stores, restored when they get them back. */
    parked: Record<string, ParkedSession>;
    /** The inline composer the modal took the stores from, handed back when the modal closes. */
    displaced: string | null;
}

export const useComposeSessionStore = create<ComposeSessionState>(() => ({
    owner: null,
    parked: {},
    displaced: null,
}));

function resetComposeStores() {
    useComposeStateStore.getState().clear();
    useComposeScheduleStateStore.getState().resetScheduleState();
}

function parkCurrent(owner: string) {
    const compose = useComposeStateStore.getState();
    if (compose.posts.every(isEmptyPost)) return false;
    const { scheduleTime, disableSchedule } = useComposeScheduleStateStore.getState();
    useComposeSessionStore.setState((state) => ({
        parked: {
            ...state.parked,
            [owner]: { compose: pick(compose, BASE_KEYS) as ComposeBaseState, scheduleTime, disableSchedule },
        },
    }));
    return true;
}

/**
 * Hand the compose stores to `owner`. Unsent content of the previous inline
 * owner is parked, and the stores start empty.
 */
export function takeOverComposeSession(owner: string) {
    const previous = useComposeSessionStore.getState().owner;
    if (previous === owner) return;
    const parked = previous !== null && previous !== COMPOSE_MODAL_OWNER ? parkCurrent(previous) : false;
    if (previous !== null) resetComposeStores();
    useComposeSessionStore.setState({
        owner,
        displaced: owner === COMPOSE_MODAL_OWNER && parked ? previous : null,
    });
}

/** Put back the content `owner` parked and make it the owner again; false when nothing was parked. */
export function restoreComposeSession(owner: string) {
    const { parked, owner: current } = useComposeSessionStore.getState();
    const session = parked[owner];
    if (!session) return false;
    if (current !== null && current !== owner) takeOverComposeSession(owner);

    useComposeStateStore.getState().apply(session.compose);
    const schedule = useComposeScheduleStateStore.getState();
    if (session.scheduleTime) schedule.updateScheduleTime(session.scheduleTime);
    else schedule.clearScheduleTime();
    schedule.updateDisableSchedule(session.disableSchedule);

    useComposeSessionStore.setState((state) => {
        const { [owner]: _, ...rest } = state.parked;
        return { owner, parked: rest };
    });
    return true;
}

/** Give the stores up (they must already be cleared); the modal's close hands them back to the displaced composer. */
export function releaseComposeSession(owner: string) {
    const { owner: current, displaced } = useComposeSessionStore.getState();
    if (current !== owner) return;
    // Hand over directly: inline composers take the stores as soon as the owner turns null.
    if (owner === COMPOSE_MODAL_OWNER && displaced && restoreComposeSession(displaced)) return;
    useComposeSessionStore.setState({ owner: null, displaced: null });
}

/** Park `owner`'s unsent content and free the stores, e.g. when its page is hidden. */
export function parkComposeSession(owner: string) {
    if (useComposeSessionStore.getState().owner !== owner) return;
    parkCurrent(owner);
    resetComposeStores();
    useComposeSessionStore.setState({ owner: null, displaced: null });
}
