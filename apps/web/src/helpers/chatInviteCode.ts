// Server only: imported by the redeem route so the code never ships to the client.

// A fixed demo code until the backend issues real invite codes.
const CHAT_INVITE_CODE = 'FIREFLY-AI-ALPHA';

export function isValidChatInviteCode(code: string) {
    return code === CHAT_INVITE_CODE;
}
