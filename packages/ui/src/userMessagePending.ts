export interface UserMessageMetadata {
    readonly optimistic?: boolean;
    readonly status?: string;
}

/** Eve projects `optimistic` until `message.received` confirms the user turn. */
export function isUserMessagePending(message: { metadata?: UserMessageMetadata }): boolean {
    return message.metadata?.optimistic === true && message.metadata.status !== 'failed';
}
