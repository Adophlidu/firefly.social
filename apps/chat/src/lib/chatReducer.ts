import {
    defaultMessageReducer,
    type EveAgentReducer,
    type EveAgentReducerEvent,
    type EveMessageData,
} from 'eve/client';

/**
 * eve's default reducer ignores `context.cleared`, so a replayed history
 * after `/clear` would still render the forgotten turns. Drop the projection
 * at that boundary; later events rebuild the thread from the next message.
 */
export function createChatReducer(): EveAgentReducer<EveMessageData> {
    const inner = defaultMessageReducer();
    return {
        initial: () => inner.initial(),
        reduce(data: EveMessageData, event: EveAgentReducerEvent): EveMessageData {
            if (event.type === 'context.cleared') return inner.initial();
            return inner.reduce(data, event);
        },
    };
}
