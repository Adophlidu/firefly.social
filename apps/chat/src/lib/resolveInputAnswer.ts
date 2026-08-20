import type { EveDynamicToolPart } from 'eve/client';

function optionLabel(
    options: ReadonlyArray<{ id: string; label: string }> | undefined,
    optionId: string | undefined,
): string | undefined {
    if (!optionId) return undefined;
    return options?.find((option) => option.id === optionId)?.label ?? optionId;
}

function outputAnswer(
    output: unknown,
    options: ReadonlyArray<{ id: string; label: string }> | undefined,
): string | undefined {
    if (!output || typeof output !== 'object') return undefined;
    const text = 'text' in output ? output.text : undefined;
    if (typeof text === 'string' && text.trim()) return text;
    const optionId = 'optionId' in output ? output.optionId : undefined;
    if (typeof optionId === 'string') return optionLabel(options, optionId);
    return undefined;
}

/**
 * Resolves the user's HITL reply for a tool part: the selected option label
 * or freeform text, from the client-projected response, the tool output, or
 * the approval reason. `undefined` when nothing has been answered yet.
 */
export function resolveInputAnswer(part: EveDynamicToolPart): string | undefined {
    const options = part.toolMetadata?.eve?.inputRequest?.options;
    const response = part.toolMetadata?.eve?.inputResponse;

    if (response?.text?.trim()) return response.text;
    const fromOption = optionLabel(options, response?.optionId);
    if (fromOption) return fromOption;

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
