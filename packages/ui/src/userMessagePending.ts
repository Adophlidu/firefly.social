export interface UserMessageMetadata {
    readonly optimistic?: boolean;
    /** Parked behind an in-flight turn; the bubble pulses until the agent accepts it. */
    readonly queued?: boolean;
    readonly status?: string;
}

/**
 * Pulse only for a follow-up that is still waiting to be accepted. An
 * immediately-sent turn (empty thread, or agent already idle) is optimistic
 * until `message.received`, but it must not pulse.
 */
export function isUserMessagePending(message: { metadata?: UserMessageMetadata }): boolean {
    return message.metadata?.queued === true && message.metadata.status !== 'failed';
}
