/**
 * The composer's text as an answer to the question the turn is waiting on: the
 * option it names, or free text where the question takes it. `undefined` when
 * it is neither, and the text goes out as an ordinary message instead.
 */
export function answerFromComposer(
    question: { requestId: string; allowFreeform?: boolean; options?: ReadonlyArray<{ id: string; label: string }> },
    text: string,
): { requestId: string; optionId?: string; text?: string } | undefined {
    if (!text) return undefined;
    const option = question.options?.find(
        (candidate) => candidate.id === text || candidate.label.trim().toLowerCase() === text.toLowerCase(),
    );
    if (option) return { requestId: question.requestId, optionId: option.id };
    return question.allowFreeform === false ? undefined : { requestId: question.requestId, text };
}
