/**
 * Base class for every failure raised by the Orb chat client.
 *
 * The package deliberately owns its error types instead of borrowing the host app's fetch errors,
 * so consumers (apps/web today, apps/dm next) can branch on them without sharing a fetch layer.
 */
export class OrbChatError extends Error {
    override name = 'OrbChatError';

    constructor(
        message: string,
        /** HTTP status of the failing response, when the failure came from the transport. */
        public readonly status?: number,
        /** Truncated response body of the failing response, so production failures stay diagnosable. */
        public readonly text?: string,
    ) {
        super(message);
    }
}

/** The caller has no usable session for the requested account, and refreshing could not produce one. */
export class DmAuthenticationError extends OrbChatError {
    override name = 'DmAuthenticationError';
}

/** Orb answered with a well-formed envelope that reports a failure. */
export class ChatApiError extends OrbChatError {
    override name = 'ChatApiError';

    constructor(
        message: string,
        public readonly route: string,
    ) {
        super(message);
    }
}
