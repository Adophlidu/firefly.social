import { beforeEach, describe, expect, test } from 'vitest';

import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import {
    COMPOSE_MODAL_OWNER,
    parkComposeSession,
    releaseComposeSession,
    restoreComposeSession,
    takeOverComposeSession,
    useComposeSessionStore,
} from '#/store/useComposeSessionStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

const INLINE = 'inline:a';
const OTHER_INLINE = 'inline:b';

function text() {
    return useComposeStateStore.getState().posts[0]?.chars;
}

beforeEach(() => {
    useComposeStateStore.getState().clear();
    useComposeScheduleStateStore.getState().resetScheduleState();
    useComposeSessionStore.setState({ owner: null, parked: {}, displaced: null });
});

describe('compose session ownership', () => {
    test('the modal parks the inline draft and hands it back on close', () => {
        takeOverComposeSession(INLINE);
        useComposeStateStore.getState().updateChars('inline draft');
        const schedule = new Date('2030-01-01T00:00:00Z');
        useComposeScheduleStateStore.getState().updateScheduleTime(schedule);

        takeOverComposeSession(COMPOSE_MODAL_OWNER);
        expect(text()).toBe('');
        expect(useComposeScheduleStateStore.getState().scheduleTime).toBeUndefined();
        useComposeStateStore.getState().updateChars('reply');

        // The modal clears the stores before releasing them.
        useComposeStateStore.getState().clear();
        releaseComposeSession(COMPOSE_MODAL_OWNER);

        expect(useComposeSessionStore.getState().owner).toBe(INLINE);
        expect(text()).toBe('inline draft');
        expect(useComposeScheduleStateStore.getState().scheduleTime).toEqual(schedule);
        expect(useComposeSessionStore.getState().parked).toEqual({});
    });

    test('the modal hands a parked draft back without freeing the stores in between', () => {
        takeOverComposeSession(INLINE);
        useComposeStateStore.getState().updateChars('inline draft');
        takeOverComposeSession(COMPOSE_MODAL_OWNER);
        useComposeStateStore.getState().clear();

        // Inline composers take the stores as soon as the owner turns null.
        const owners: Array<string | null> = [];
        const unsubscribe = useComposeSessionStore.subscribe((state) => owners.push(state.owner));
        releaseComposeSession(COMPOSE_MODAL_OWNER);
        unsubscribe();

        expect(owners).not.toContain(null);
        expect(useComposeSessionStore.getState().owner).toBe(INLINE);
    });

    test('an empty inline composer is not parked, so the modal close leaves the stores free', () => {
        takeOverComposeSession(INLINE);
        takeOverComposeSession(COMPOSE_MODAL_OWNER);
        releaseComposeSession(COMPOSE_MODAL_OWNER);

        expect(useComposeSessionStore.getState().owner).toBe(null);
        expect(restoreComposeSession(INLINE)).toBe(false);
    });

    test('another inline composer parks the first one until it is restored', () => {
        takeOverComposeSession(INLINE);
        useComposeStateStore.getState().updateChars('first');

        takeOverComposeSession(OTHER_INLINE);
        expect(text()).toBe('');
        useComposeStateStore.getState().updateChars('second');

        expect(restoreComposeSession(INLINE)).toBe(true);
        expect(text()).toBe('first');
        expect(useComposeSessionStore.getState().owner).toBe(INLINE);

        expect(restoreComposeSession(OTHER_INLINE)).toBe(true);
        expect(text()).toBe('second');
    });

    test('a hidden page parks its draft and frees the stores', () => {
        takeOverComposeSession(INLINE);
        useComposeStateStore.getState().updateChars('kept');

        parkComposeSession(INLINE);
        expect(useComposeSessionStore.getState().owner).toBe(null);
        expect(text()).toBe('');

        expect(restoreComposeSession(INLINE)).toBe(true);
        expect(text()).toBe('kept');
    });

    test('park and release ignore a composer that does not own the stores', () => {
        takeOverComposeSession(INLINE);
        useComposeStateStore.getState().updateChars('mine');

        parkComposeSession(OTHER_INLINE);
        releaseComposeSession(OTHER_INLINE);

        expect(useComposeSessionStore.getState().owner).toBe(INLINE);
        expect(text()).toBe('mine');
    });
});
