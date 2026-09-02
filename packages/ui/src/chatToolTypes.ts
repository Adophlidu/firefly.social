/**
 * Eve-shaped tool-call / message types without an `eve` package dependency.
 * Live `EveDynamicToolPart` / `EveMessage` values from apps/chat satisfy these
 * structurally, so the catalog can drive the same components with fixtures.
 */

export type ChatToolState =
    | 'input-streaming'
    | 'input-available'
    | 'approval-requested'
    | 'approval-responded'
    | 'output-available'
    | 'output-error'
    | 'output-denied';

export interface ChatInputOption {
    readonly id: string;
    readonly label: string;
    readonly style?: string;
}

export interface ChatInputRequest {
    /** Eve types this as `unknown`; keep it open so live parts assign structurally. */
    readonly kind?: unknown;
    readonly prompt?: string;
    readonly requestId: string;
    readonly allowFreeform?: boolean;
    readonly options?: readonly ChatInputOption[];
    readonly action?: unknown;
}

export interface ChatInputResponse {
    readonly optionId?: string;
    readonly text?: string;
}

export interface ChatToolApproval {
    readonly id?: string;
    readonly reason?: string;
}

export interface ChatToolMetadata {
    readonly eve?: {
        readonly kind?: string;
        readonly name?: string;
        readonly inputRequest?: ChatInputRequest;
        readonly inputResponse?: ChatInputResponse;
    };
}

export interface ChatToolPart {
    readonly type: 'dynamic-tool';
    readonly toolCallId: string;
    readonly toolName: string;
    readonly state: ChatToolState;
    readonly input?: unknown;
    readonly output?: unknown;
    readonly errorText?: string;
    readonly approval?: ChatToolApproval;
    readonly toolMetadata?: ChatToolMetadata;
}

export interface ChatTextPart {
    readonly type: 'text';
    readonly text: string;
    readonly state?: string;
}

export interface ChatReasoningPart {
    readonly type: 'reasoning';
    readonly text: string;
    readonly state?: string;
    readonly stepIndex?: number;
}

export type ChatAuthorizationOutcome = 'authorized' | 'declined' | 'failed' | 'timed-out';

export interface ChatAuthorizationPart {
    readonly type: 'authorization';
    /**
     * The authorization source's stable id — `okx_cex` for a credential bind
     * card, an OAuth connection name otherwise. eve puts it on the projected
     * part; the card uses it to route its button to the matching form.
     */
    readonly name?: string;
    readonly displayName: string;
    readonly description: string;
    readonly state?: string;
    readonly outcome?: ChatAuthorizationOutcome;
    readonly reason?: string;
    readonly authorization?: {
        readonly url?: string;
        readonly userCode?: string;
        readonly instructions?: string;
        readonly expiresAt?: string;
        readonly displayName?: string;
    };
}

export interface ChatStepStartPart {
    readonly type: 'step-start';
}

export interface ChatFilePart {
    readonly type: 'file';
    readonly mediaType: string;
    readonly url?: string;
    readonly filename?: string;
    readonly size?: number;
}

export type ChatMessagePart =
    | ChatToolPart
    | ChatTextPart
    | ChatReasoningPart
    | ChatAuthorizationPart
    | ChatStepStartPart
    | ChatFilePart;

export interface ChatMessage {
    readonly id: string;
    readonly role?: string;
    readonly parts: readonly ChatMessagePart[];
    readonly metadata?: {
        readonly optimistic?: boolean;
        readonly queued?: boolean;
        readonly status?: string;
        readonly turnId?: string;
    };
}

/** Subset of eve stream events used to time activity rows. Extra fields are ignored. */
export interface ChatStreamEvent {
    readonly type: string;
    readonly meta?: { readonly at?: string };
    readonly data?: {
        readonly actions?: ReadonlyArray<{ readonly callId: string }>;
        readonly result?: { readonly callId: string };
        readonly turnId?: string;
        readonly stepIndex?: number;
    };
}

export function isChatToolPart(part: ChatMessagePart): part is ChatToolPart {
    return part.type === 'dynamic-tool';
}

/** True when markdown would render visible copy, not just an empty wrapper. */
export function hasVisibleText(text: string): boolean {
    return text.trim().length > 0;
}
