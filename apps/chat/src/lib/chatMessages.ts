import type {
    ChatAuthorizationOutcome,
    ChatAuthorizationPart,
    ChatInputRequest,
    ChatMessage,
    ChatMessagePart,
    ChatToolApproval,
    ChatToolPart,
    ChatToolState,
} from '@dimensiondev/ui/chatToolTypes';
import type { EveInteractionPart, EveMessage, EveMessagePart, EveToolPart, SessionStreamEvent } from 'eve/client';
import { type Interaction, signInEnding } from 'eve/events';

import { clearCommandMessageId, createClearCommandMessage, isSessionCommandMessage } from '#/lib/clearCommand.js';
import { compactCommandMessageId, createCompactCommandMessage } from '#/lib/compactCommand.js';

/**
 * eve 1.0 projects a session into `EveMessage[]` with `tool` and
 * `interaction` parts. The shared chat components in `@dimensiondev/ui` render
 * the older UIMessage-style view model (`dynamic-tool` parts with
 * `toolMetadata.eve.inputRequest`, `authorization` parts), which the UI
 * catalog's fixtures also use, so this module maps eve's messages onto it.
 */

export interface OptimisticUserFilePart {
    readonly mediaType: string;
    readonly url: string;
    readonly filename?: string;
    readonly size?: number;
}

export interface PendingOptimisticUserTurn {
    readonly text: string;
    readonly files: readonly OptimisticUserFilePart[];
}

const SKILL_TOOL_NAME = 'eve__skill';

function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function metadataKind(part: EveToolPart): string {
    switch (part.kind) {
        case 'skill':
            return 'load-skill';
        case 'agent':
            return 'subagent-call';
        default:
            return 'tool-call';
    }
}

/** The user's own skills load as `skills__<name>`; show them by their bare name. */
const USER_SKILL_PREFIX = 'skills__';

/** A skill load renders under one canonical tool name with the skill named in its input. */
function toolIdentity(part: EveToolPart): { toolName: string; input: unknown } {
    if (part.kind !== 'skill') return { toolName: part.name, input: part.input };
    const input = isRecord(part.input) ? part.input : {};
    const name = typeof input.name === 'string' ? input.name : part.name;
    const bare = name.startsWith(USER_SKILL_PREFIX) ? name.slice(USER_SKILL_PREFIX.length) : name;
    return { toolName: SKILL_TOOL_NAME, input: { ...input, name: bare } };
}

/** The `inputRequest` shape the cards read: approvals are `tool-approval`, keyed by the interaction id. */
function inputRequestOf(interaction: Interaction, toolName: string, input: unknown): ChatInputRequest {
    const { request } = interaction;
    return {
        kind: request.kind === 'approval' ? 'tool-approval' : request.kind,
        prompt: request.prompt,
        requestId: interaction.interactionId,
        ...(request.allowFreeform === undefined ? {} : { allowFreeform: request.allowFreeform }),
        ...(request.options ? { options: request.options } : {}),
        ...(request.display ? { display: request.display } : {}),
        action: { toolName: interaction.call?.name ?? toolName, input: interaction.call?.input ?? input },
    } as ChatInputRequest;
}

/** Only an approval, a question or a budget prompt holds a call card open for an answer. */
function isAnswerable(interaction: Interaction | undefined): interaction is Interaction {
    return interaction !== undefined && interaction.request.kind !== 'sign-in';
}

/** A person decided; every other outcome (a cancelled turn, an expiry) ended the request without one. */
function wasCancelled(interaction: Interaction | undefined): boolean {
    return (
        interaction?.outcome !== undefined && interaction.outcome !== 'accepted' && interaction.outcome !== 'declined'
    );
}

function toolStateOf(part: EveToolPart): {
    state: ChatToolState;
    approval?: ChatToolApproval & { approved?: boolean };
    errorText?: string;
    partial?: true;
} {
    const interaction = isAnswerable(part.interaction) ? part.interaction : undefined;
    const approvalId = interaction?.interactionId;
    const answered = interaction?.answer;
    const approved = approvalId === undefined ? undefined : { id: approvalId, approved: true };
    const responded = () => ({
        state: 'approval-responded' as const,
        approval: {
            id: approvalId,
            ...(interaction?.outcome === 'accepted' || answered?.optionId === 'approve' ? { approved: true } : {}),
            ...(answered?.text ? { reason: answered.text } : {}),
        },
    });

    if (part.state === 'streaming') return { state: 'input-streaming' };
    const settled = part.state === 'completed' || part.state === 'failed' || part.state === 'rejected';
    if (interaction?.status === 'open' && !settled) {
        return answered ? responded() : { state: 'approval-requested', approval: { id: interaction.interactionId } };
    }

    switch (part.state) {
        case 'completed':
            return { state: 'output-available', ...(approved ? { approval: approved } : {}) };
        case 'failed':
            return {
                state: 'output-error',
                errorText: part.error?.message ?? 'Action failed.',
                ...(approved ? { approval: approved } : {}),
            };
        case 'rejected':
            // `interaction.reason` is eve's internal code (`superseded-by-message`), never shown.
            return {
                state: 'output-denied',
                approval: {
                    id: approvalId ?? part.callId,
                    approved: false,
                    ...(wasCancelled(interaction)
                        ? { reason: 'Tool execution was cancelled.' }
                        : part.error?.message
                          ? { reason: part.error.message }
                          : {}),
                },
            };
        case 'cancelled':
            return approvalId !== undefined && wasCancelled(interaction)
                ? {
                      state: 'output-denied',
                      approval: { id: approvalId, approved: false, reason: 'Tool execution was cancelled.' },
                  }
                : { state: 'output-error', errorText: part.error?.message ?? 'Action was cancelled.' };
        default:
            // requested, approval, running, blocked
            if (part.output !== undefined) {
                return { state: 'output-available', partial: true, ...(approved ? { approval: approved } : {}) };
            }
            return answered ? responded() : { state: 'input-available' };
    }
}

function toChatToolPart(part: EveToolPart): ChatToolPart {
    const { toolName, input } = toolIdentity(part);
    const interaction = isAnswerable(part.interaction) ? part.interaction : undefined;
    const { state, approval, errorText, partial } = toolStateOf(part);
    const answer = interaction?.answer;
    return {
        type: 'dynamic-tool',
        toolCallId: part.callId,
        toolName,
        state,
        ...(state === 'input-streaming' ? { inputText: part.inputText } : {}),
        ...(input === undefined ? {} : { input }),
        ...(part.output === undefined || state === 'output-error' ? {} : { output: part.output }),
        ...(errorText === undefined ? {} : { errorText }),
        ...(approval === undefined ? {} : { approval }),
        ...(partial ? { partial } : {}),
        stepIndex: part.stepIndex,
        toolMetadata: {
            eve: {
                kind: metadataKind(part),
                name: part.name,
                label: part.label,
                ...(interaction ? { inputRequest: inputRequestOf(interaction, toolName, input) } : {}),
                ...(answer && (answer.optionId !== undefined || answer.text !== undefined)
                    ? {
                          inputResponse: {
                              ...(answer.optionId === undefined ? {} : { optionId: answer.optionId }),
                              ...(answer.text === undefined ? {} : { text: answer.text }),
                          },
                      }
                    : {}),
            },
        },
    } as ChatToolPart;
}

function authorizationOutcome(interaction: Interaction): ChatAuthorizationOutcome | undefined {
    if (interaction.outcome === undefined) return undefined;

    switch (signInEnding(interaction.outcome)) {
        case 'connected':
            return 'authorized';
        // Stopping the turn cancels the sign-in. The card has no wording of its own for that;
        // "declined" is true to it, and "completed" was not.
        case 'cancelled':
        case 'declined':
            return 'declined';
        case 'failed':
            return 'failed';
        case 'timed out':
            return 'timed-out';
        default:
            return undefined;
    }
}

/**
 * A sign-in prompt as the bind card reads it. `authorization.url` is whatever
 * the connection put in `signIn.url`; for a credential provider (`okx_cex`)
 * that is the parked turn's resume callback, carried as data.
 */
function toAuthorizationPart(part: EveInteractionPart): ChatAuthorizationPart {
    const signIn = part.request.signIn;
    const name = signIn?.name ?? part.request.title ?? 'sign-in';
    const displayName = signIn?.displayName ?? part.request.title ?? name;
    const outcome = authorizationOutcome(part);
    return {
        type: 'authorization',
        name,
        displayName,
        description: signIn?.instructions ?? part.request.prompt,
        state: part.status === 'open' ? 'required' : 'completed',
        // `part.reason` is eve's internal code; the outcome says how it ended.
        ...(outcome === undefined ? {} : { outcome }),
        authorization: {
            ...(signIn?.url ? { url: signIn.url } : {}),
            ...(signIn?.userCode ? { userCode: signIn.userCode } : {}),
            ...(signIn?.instructions ? { instructions: signIn.instructions } : {}),
            ...(signIn?.expiresAt ? { expiresAt: signIn.expiresAt } : {}),
            displayName,
        },
    };
}

/** A question or budget prompt no call carries renders as the card a call would have. */
function toInteractionToolPart(part: EveInteractionPart): ChatToolPart {
    const toolName = part.request.kind === 'question' ? 'ask_question' : part.request.kind;
    const input = { prompt: part.request.prompt, ...(part.request.options ? { options: part.request.options } : {}) };
    return toChatToolPart({
        type: 'tool',
        callId: part.interactionId,
        stepIndex: part.stepIndex,
        kind: 'tool',
        name: toolName,
        label: part.request.title ?? toolName,
        interaction: part,
        state: part.status === 'open' ? 'blocked' : part.outcome === 'accepted' ? 'completed' : 'cancelled',
        input,
        ...(part.answer ? { output: part.answer } : {}),
    } as EveToolPart);
}

function toChatPart(part: EveMessagePart): ChatMessagePart {
    switch (part.type) {
        case 'tool':
            return toChatToolPart(part);
        case 'interaction':
            return part.request.kind === 'sign-in' ? toAuthorizationPart(part) : toInteractionToolPart(part);
        default:
            return part;
    }
}

/**
 * eve completes a model run's reasoning only when the run settles, or when
 * text starts, so a run that thinks and then calls tools commits its calls
 * first and eve's `messages` show the thinking under them. The model thought
 * first: move each reasoning part above the calls (and their requests for
 * input) of its own step that precede it. Text already completes before a
 * call starts, so it stays where it is.
 */
function reasoningFirst(parts: readonly EveMessagePart[]): readonly EveMessagePart[] {
    if (!parts.some((part) => part.type === 'reasoning')) return parts;
    const ordered: EveMessagePart[] = [];
    for (const part of parts) {
        let index = ordered.length;
        if (part.type === 'reasoning' && part.stepIndex !== undefined) {
            while (index > 0) {
                const previous = ordered[index - 1]!;
                const isCall = previous.type === 'tool' || previous.type === 'interaction';
                if (!isCall || previous.stepIndex !== part.stepIndex) break;
                index -= 1;
            }
        }
        ordered.splice(index, 0, part);
    }

    return ordered;
}

const adapted = new WeakMap<EveMessage, ChatMessage>();

/** One eve message in the chat view model. Cached by identity, so unchanged turns keep theirs. */
export function toChatMessage(message: EveMessage): ChatMessage {
    let chat = adapted.get(message);
    if (!chat) {
        chat = {
            id: message.id,
            role: message.role,
            parts: (message.role === 'assistant' ? reasoningFirst(message.parts) : message.parts).map(toChatPart),
            ...(message.metadata ? { metadata: message.metadata } : {}),
        };
        adapted.set(message, chat);
    }
    return chat;
}

interface SessionCommandMarker {
    readonly id: string;
    readonly line: number;
}

/**
 * What a scan of the stream tells the projection: the latest completed
 * `/clear`, the manual `/compact`s after it, and where each turn started.
 * Built incrementally, because eve appends to `events` on every delta.
 */
class SessionCommandScan {
    #events: readonly SessionStreamEvent[] = [];
    #manualCompactions = new Set<string>();
    clear: SessionCommandMarker | undefined;
    compacts: SessionCommandMarker[] = [];
    readonly turnLines = new Map<string, number>();

    update(events: readonly SessionStreamEvent[]): void {
        const previous = this.#events;
        const extends_ =
            events.length >= previous.length &&
            (previous.length === 0 || events[previous.length - 1] === previous[previous.length - 1]);
        if (!extends_) this.#reset();

        for (let index = extends_ ? previous.length : 0; index < events.length; index += 1) {
            this.#observe(events[index]!);
        }

        this.#events = events;
    }

    #reset(): void {
        this.#manualCompactions.clear();
        this.clear = undefined;
        this.compacts = [];
        this.turnLines.clear();
    }

    #observe(event: SessionStreamEvent): void {
        const line = event.meta.position.line;
        switch (event.type) {
            case 'turn.started':
                this.turnLines.set(event.data.turnId, line);
                break;
            case 'context.started':
                // A threshold compaction runs inside a turn; only a manual one gets a row.
                if (event.data.kind === 'compaction' && event.data.turnId === undefined) {
                    this.#manualCompactions.add(event.data.changeId);
                }
                break;
            case 'context.settled':
                if (event.data.outcome !== 'completed') break;
                if (event.data.kind === 'clear') {
                    this.clear = { id: clearCommandMessageId(event.data.changeId), line };
                    this.compacts = [];
                } else if (event.data.kind === 'compaction' && this.#manualCompactions.has(event.data.changeId)) {
                    this.compacts = [...this.compacts, { id: compactCommandMessageId(event.data.changeId), line }];
                }
                break;
            default:
                break;
        }
    }
}

/**
 * eve's `messages` hold only the conversation since the latest `/clear`, and
 * show neither command. Put the `/clear` at the top and each manual
 * `/compact` where it ran: before the first turn that started after it.
 */
function withSessionCommands(messages: readonly ChatMessage[], scan: SessionCommandScan): readonly ChatMessage[] {
    if (!scan.clear && scan.compacts.length === 0) return messages;
    const rows: ChatMessage[] = scan.clear
        ? [createClearCommandMessage(scan.clear.id, 'complete'), ...messages]
        : [...messages];
    for (const compact of scan.compacts) {
        const index = rows.findIndex((message) => {
            if (isSessionCommandMessage(message)) return false;
            const turnId = message.metadata?.turnId;
            if (turnId === undefined) return true;
            return (scan.turnLines.get(turnId) ?? Number.POSITIVE_INFINITY) > compact.line;
        });
        const row = createCompactCommandMessage(compact.id, 'complete');
        if (index === -1) rows.push(row);
        else rows.splice(index, 0, row);
    }

    return rows;
}

/** For a read-only copy (a share): eve's messages plus the session command rows. */
export function projectChatMessages(
    messages: readonly EveMessage[],
    events: readonly SessionStreamEvent[],
): readonly ChatMessage[] {
    const scan = new SessionCommandScan();
    scan.update(events);
    return withSessionCommands(messages.map(toChatMessage), scan);
}

/**
 * eve shows a submitted message as text, with its files reduced to
 * `[file: name]`. Stash the real file parts here before a send so the
 * optimistic row can render thumbnails.
 */
let pendingOptimisticUserTurn: PendingOptimisticUserTurn | null = null;

export function setPendingOptimisticUserTurn(turn: PendingOptimisticUserTurn | null): void {
    pendingOptimisticUserTurn = turn;
}

const OPTIMISTIC_ID_PREFIX = 'optimistic:';

/** A message this tab sent that eve could not deliver (an HTTP error, a lost connection). */
export function isFailedSubmission(message: ChatMessage): boolean {
    return message.role === 'user' && message.metadata?.status === 'failed';
}

/**
 * The newest message that is part of the conversation. A failed submission
 * only stands in for what the person tried to send; the reply before it is
 * still the one its controls (answers, regenerate, follow-ups) belong to.
 */
export function latestConversationIndex(messages: readonly ChatMessage[]): number {
    return messages.findLastIndex((message) => !isFailedSubmission(message));
}

function withLocalFiles(message: ChatMessage, pending: PendingOptimisticUserTurn): ChatMessage {
    const status = message.metadata?.status;
    if (status === 'submitted' || status === 'failed') {
        const parts: ChatMessagePart[] = [];
        if (pending.text) parts.push({ type: 'text', text: pending.text });

        for (const file of pending.files) {
            parts.push({
                type: 'file',
                mediaType: file.mediaType,
                url: file.url,
                filename: file.filename,
                size: file.size,
            });
        }

        return { ...message, parts };
    }

    // Confirmed: eve's copy carries no URL (dropped `data:`) or the library's
    // authenticated content URL, which an `<img>` cannot load until it is
    // fetched. Keep the local preview URLs instead, matched by order.
    let fileIndex = 0;
    const parts = message.parts.map((part) => {
        if (part.type !== 'file') return part;
        const local = pending.files[fileIndex];
        fileIndex += 1;
        return local ? { ...part, url: local.url } : part;
    });
    return { ...message, parts };
}

/**
 * The live chat's projection. eve keeps an optimistic row's id
 * (`optimistic:<submission>:user`) after the server confirms it, so the files
 * stashed for a send are bound to that id the first time it shows up.
 *
 * eve keeps a failed submission until `newSession()` and lists it after every
 * turn, so a retry's reply would render above it. Its text goes back to the
 * composer when it fails; like eve 0.80, the row lasts only until the next
 * send replaces it.
 */
export function createChatMessageProjector() {
    const scan = new SessionCommandScan();
    const boundFiles = new Map<string, PendingOptimisticUserTurn | null>();
    const submissionOrder = new Map<string, number>();
    const patched = new WeakMap<ChatMessage, ChatMessage>();

    return function project(
        messages: readonly EveMessage[],
        events: readonly SessionStreamEvent[],
    ): readonly ChatMessage[] {
        scan.update(events);

        for (const message of messages) {
            if (message.role !== 'user' || !message.id.startsWith(OPTIMISTIC_ID_PREFIX)) continue;
            if (!submissionOrder.has(message.id)) submissionOrder.set(message.id, submissionOrder.size);
        }

        const newestSubmission = submissionOrder.size - 1;
        const live = messages.filter(
            (message) =>
                message.role !== 'user' ||
                message.metadata?.status !== 'failed' ||
                submissionOrder.get(message.id) === newestSubmission,
        );
        const chatMessages = live.map((message) => {
            const chat = toChatMessage(message);
            if (chat.role !== 'user' || !chat.id.startsWith(OPTIMISTIC_ID_PREFIX)) return chat;
            let pending = boundFiles.get(chat.id);
            if (pending === undefined) {
                pending = pendingOptimisticUserTurn;
                pendingOptimisticUserTurn = null;
                boundFiles.set(chat.id, pending);
            }
            if (!pending?.files.length) return chat;
            let withFiles = patched.get(chat);
            if (!withFiles) {
                withFiles = withLocalFiles(chat, pending);
                patched.set(chat, withFiles);
            }
            return withFiles;
        });
        return withSessionCommands(chatMessages, scan);
    };
}
