export const ORB_CHAT_API_URL = 'https://us-central1-stellar-verve-314311.cloudfunctions.net/MAINNET-CHAT';
export const ORB_QUERIES_API_URL = 'https://us-central1-stellar-verve-314311.cloudfunctions.net/MAINNET-QUERIES';
export const ORB_MUTATIONS_API_URL = 'https://us-central1-stellar-verve-314311.cloudfunctions.net/MAINNET-MUTATIONS';

/** Default path of the host app's DM proxy route, which forwards to the Orb endpoints above. */
export const ORB_CHAT_PROXY_BASE_URL = '/api/orb/chat';

/**
 * Default request timeout. A stalled DM request must not hang forever — the send bubble would stay
 * "sending" and the realtime token would never renew. Matches the client-side timeout the app's
 * fetch helper applied before this package owned the transport.
 */
export const DEFAULT_REQUEST_TIMEOUT_MS = 3 * 60 * 1000;

export const CHAT_CHANNEL_PAGE_LIMIT = 20;
export const CHAT_MESSAGE_PAGE_LIMIT = 30;
export const CHAT_PROFILE_SEARCH_PAGE_LIMIT = 10;
export const MAX_CHAT_MESSAGE_LENGTH = 500;
export const MAX_CHAT_ATTACHMENTS = 10;
export const MAX_CHAT_ATTACHMENT_BYTES = 50 * 1024 * 1024;
