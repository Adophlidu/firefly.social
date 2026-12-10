import { createContext } from 'react';

/**
 * Sends an ActionChips label as the next user message. Only the latest reply
 * gets one; without it the chips are not drawn. Kept out of the OpenUI runtime
 * module so `OpenUiReply` can provide it without loading that runtime.
 */
export const OpenUiFollowupContext = createContext<((text: string) => void) | undefined>(undefined);
