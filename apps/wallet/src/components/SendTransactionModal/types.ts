import { createContext, useContext } from 'react';
import { z } from 'zod';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { RecipientItemProps } from '#/components/SendTransactionModal/RecipientItem.js';
import type { SendDraftToken } from '#/helpers/send/aggregateSendTokens.js';
import type { Token } from '#/providers/types/Transfer.js';

export enum RoutePath {
    Amount = '/send/amount',
    SelectToken = '/send/tokens',
    SelectNetwork = '/send/network',
    SearchRecipients = '/send/recipients',
    Failed = '/send/failed',
    Success = '/send/success',
}

/**
 * Search schema of the send family. Every send route re-declares it (TanStack
 * replaces the merged search object when a child defines its own schema, so a
 * param missing from the child's schema silently drops).
 */
export const sendSearchSchema = z.object({
    /** Sub-account whose assets the flow sends; the default keeps legacy links. */
    account: z.enum(['tokens', 'predictions', 'perps']).optional(),
});

export type SendSearch = z.infer<typeof sendSearchSchema>;

export interface FormValues {
    to: string;
    amount: string;
    token: Token;
    recipient?: RecipientItemProps;
}

interface SendTokenContextValue {
    token: Token | null;
    setToken: (token: Token | null) => void;
    /** Token picked on Select Token, awaiting its network (steps 1→2 of the wizard). */
    draft: SendDraftToken | null;
    setDraft: (draft: SendDraftToken | null) => void;
    /** Sub-account of the flow; undefined behaves as the tokens account. */
    account?: PortfolioAccount;
}

export const SendTokenContext = createContext<SendTokenContextValue>({
    token: null,
    setToken: () => {},
    draft: null,
    setDraft: () => {},
});

export function useSendToken() {
    return useContext(SendTokenContext);
}

/** Search object that keeps the account param on step-to-step navigations. */
export function useSendStepSearch(): SendSearch {
    const { account } = useSendToken();
    return account && account !== 'tokens' ? { account } : {};
}

/**
 * Sending to an arbitrary recipient is only wired for the tokens account
 * (FW-8185 backend gaps 2 and 3 cover Predictions/Perps destinations).
 */
export function isAccountSendSupported(account: PortfolioAccount | undefined): boolean {
    return account === undefined || account === 'tokens';
}
