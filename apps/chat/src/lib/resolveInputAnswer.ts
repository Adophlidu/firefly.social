import type { EveDynamicToolPart } from 'eve/client';

interface InputOption {
    readonly id: string;
    readonly label: string;
}

interface InputAnswerSource {
    readonly optionId?: string;
    readonly text?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function parseJsonValue(value: unknown): unknown {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;

    try {
        return JSON.parse(trimmed);
    } catch {
        return value;
    }
}

/** Unwrap AI SDK `{ type: 'json' | 'text', value }` envelopes and JSON strings. */
function unwrapOutput(output: unknown): unknown {
    const parsed = parseJsonValue(output);
    const record = asRecord(parsed);
    if (!record) return parsed;
    if ((record.type === 'json' || record.type === 'text') && 'value' in record) return record.value;
    return parsed;
}

function optionLabel(options: readonly InputOption[] | undefined, optionId: string | undefined): string | undefined {
    if (!optionId) return undefined;
    return options?.find((option) => option.id === optionId)?.label ?? optionId;
}

function optionsFromUnknown(value: unknown): readonly InputOption[] | undefined {
    const options = asRecord(value)?.options;
    if (!Array.isArray(options)) return undefined;

    const parsed: InputOption[] = [];
    for (const option of options) {
        const record = asRecord(option);
        if (typeof record?.id !== 'string' || typeof record.label !== 'string') continue;
        parsed.push({ id: record.id, label: record.label });
    }

    return parsed.length > 0 ? parsed : undefined;
}

function partOptions(part: EveDynamicToolPart): readonly InputOption[] | undefined {
    return part.toolMetadata?.eve?.inputRequest?.options ?? optionsFromUnknown(part.input);
}

function answerFromSource(
    source: InputAnswerSource | undefined,
    options: readonly InputOption[] | undefined,
): string | undefined {
    if (!source) return undefined;
    if (source.text?.trim()) return source.text;
    return optionLabel(options, source.optionId);
}

function outputAnswer(output: unknown, options: readonly InputOption[] | undefined): string | undefined {
    const unwrapped = unwrapOutput(output);
    if (typeof unwrapped === 'string' && unwrapped.trim()) return unwrapped;
    const record = asRecord(unwrapped);
    if (!record) return undefined;
    const text = typeof record.text === 'string' ? record.text : undefined;
    if (text?.trim()) return text;
    return typeof record.optionId === 'string' ? optionLabel(options, record.optionId) : undefined;
}

/**
 * Resolves the user's HITL reply for a tool part: the selected option label
 * or freeform text, from the client-projected response, a locally remembered
 * response (history replay drops `client.input.responded`), the tool output,
 * or the approval reason. `undefined` when nothing has been answered yet.
 */
export function resolveInputAnswer(part: EveDynamicToolPart, storedResponse?: InputAnswerSource): string | undefined {
    const options = partOptions(part);
    const fromLive = answerFromSource(part.toolMetadata?.eve?.inputResponse, options);
    if (fromLive) return fromLive;
    const fromStored = answerFromSource(storedResponse, options);
    if (fromStored) return fromStored;

    if (part.state === 'output-available') {
        const fromOutput = outputAnswer(part.output, options);
        if (fromOutput) return fromOutput;
    }

    if (part.approval?.reason?.trim()) return part.approval.reason;
    return undefined;
}

export function isQuestionInputPart(part: EveDynamicToolPart): boolean {
    return part.toolName === 'ask_question' || part.toolMetadata?.eve?.inputRequest?.kind === 'question';
}

function promptFromUnknown(value: unknown): string | undefined {
    if (!value || typeof value !== 'object' || !('prompt' in value)) return undefined;
    const prompt = value.prompt;
    return typeof prompt === 'string' && prompt.trim() ? prompt.trim() : undefined;
}

/**
 * The question text for an `ask_question` (or `kind: 'question'`) HITL card.
 * Prefers `inputRequest.prompt`, then the tool call's own `input.prompt`.
 */
export function resolveInputPrompt(part: EveDynamicToolPart): string | undefined {
    return promptFromUnknown(part.toolMetadata?.eve?.inputRequest) ?? promptFromUnknown(part.input);
}

export function inputRequestId(part: EveDynamicToolPart): string | undefined {
    return part.toolMetadata?.eve?.inputRequest?.requestId ?? part.approval?.id;
}
