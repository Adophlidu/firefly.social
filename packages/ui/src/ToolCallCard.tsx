'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { BashToolResult } from '#/BashToolResult.js';
import type { ChatToolPart } from '#/chatToolTypes.js';
import { CodeToolResult, FileDiffStat } from '#/CodeToolResult.js';
import { getStoredInputResponse } from '#/inputResponseStore.js';
import { parseBashResult } from '#/parseBashResult.js';
import { parseFileDiff } from '#/parseFileDiff.js';
import { fileDiffStatFromLines, parseFileWrite } from '#/parseFileWrite.js';
import { areTodosFinished, parseTodoResult } from '#/parseTodoResult.js';
import { QuestionOptionList } from '#/QuestionOptionList.js';
import { inputRequestId, isQuestionInputPart, resolveInputAnswer, resolveInputPrompt } from '#/resolveInputAnswer.js';
import { customApprovalPrompt, describeSandboxDomainApproval } from '#/sandboxDomainApproval.js';
import { TodoToolResult } from '#/TodoToolResult.js';
import css from '#/ToolCallCard.module.css';
import { ToolErrorResult } from '#/ToolErrorResult.js';
import { isAgentInternalToolError, toolRowDetail, toolRowFailureReason, toolRowModel } from '#/toolRowModel.js';
import {
    describeWalletApprovalFromPart,
    type WalletRiskRequest,
    type WalletTokenInfo,
    type WalletTokenRequest,
} from '#/walletApproval.js';
import { WalletToolResult, WalletToolResultStatus } from '#/WalletToolResult.js';

interface ToolCallCardProps {
    part: ChatToolPart;
    /** True when this part sits on the latest message. */
    interactive: boolean;
    /**
     * True only while the owning message is actively streaming a live turn.
     * Gates the sandbox-preview auto-open (see below) so reloading a page and
     * replaying history never pops the Media Viewer open on its own — only a
     * turn happening right now does.
     */
    isStreaming: boolean;
    /** False when a parent activity row already shows the preview action. */
    showPreviewButton?: boolean;
    /** Host-owned sandbox preview control; omitted in catalog / when the parent row already shows it. */
    previewButton?: ReactNode;
    /** Hide bash/file/todo bodies so a parent live window stays one line. */
    summaryOnly?: boolean;
    /** Prior contents of this path, used to show only the changed lines on update. */
    previousFileContent?: string | null;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    resolveWalletToken?: (request: WalletTokenRequest) => Promise<WalletTokenInfo | null>;
    resolveWalletRisk?: (request: WalletRiskRequest) => Promise<string[] | null>;
}

/** Phrase after the tool name. In-flight keeps the separator dot; settled rows drop it and mute the detail. */
function ToolRowPhrase({
    running,
    href,
    danger,
    children,
}: {
    running: boolean;
    href?: string | null;
    danger?: boolean;
    children: ReactNode;
}) {
    const color = danger ? 'text-danger' : running ? 'text-second' : 'text-third';
    const detail = href ? (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn('min-w-0 truncate text-xs hover:underline', color)}
        >
            {children}
        </a>
    ) : (
        <span className={cn('min-w-0 truncate text-xs', color)}>{children}</span>
    );

    if (running) {
        return (
            <>
                <span className="bg-second mx-2 size-0.5 shrink-0 rounded-full" aria-hidden />
                {detail}
            </>
        );
    }

    return <span className="ml-1.5 flex min-w-0">{detail}</span>;
}

function ToolRowExpandChevron({ expanded }: { expanded: boolean }) {
    return (
        <ChevronRightIcon
            width={14}
            height={14}
            className={cn(
                'text-second ml-1.5 size-3.5 shrink-0 transition',
                expanded
                    ? 'rotate-90 opacity-100'
                    : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
            )}
            aria-hidden
        />
    );
}

/** Check inherits `currentColor` so it matches the answer text. */
function ChosenAnswer({ answer, layout }: { answer: string; layout: 'summary' | 'choice' | 'chip' }) {
    if (layout === 'summary') {
        return (
            <span className="text-third ml-1.5 flex min-w-0 items-center gap-1">
                <CheckIcon width={12} height={12} className="shrink-0" aria-hidden />
                <span className="min-w-0 truncate text-xs">{answer}</span>
            </span>
        );
    }

    if (layout === 'chip') {
        return (
            <span className="bg-lightBg text-main inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-bold">
                <CheckIcon width={12} height={12} className="shrink-0" aria-hidden />
                {answer}
            </span>
        );
    }

    return (
        <div className="text-main flex items-center gap-2.5 px-2 py-1.5 text-sm">
            <CheckIcon width={14} height={14} className="shrink-0" aria-hidden />
            <span className="whitespace-pre-wrap leading-5">{answer}</span>
        </div>
    );
}

/**
 * One tool-call summary row, adapted from eve's own reference chat UI
 * (deepseek-harness's packages/client/ui-tool/src/client/tool/components/ToolRow.tsx):
 * a single collapsed line — tool name, then a one-line schema-aware phrase.
 * The detail tracks live status: a short phrase while the call is in flight,
 * a result sentence once it arrives. Failed calls collapse to Failed plus
 * a short reason (red); denied calls use Denied without the error color.
 * Model-only errors (redirect, call-again) keep the invocation phrase and
 * skip the error color. Click a user-facing failure to open the same result
 * panel as success — invocation plus the full error. `bash` failures reuse
 * the terminal and start collapsed.
 * `write_file` and successful `bash` hide this summary row once their code
 * panel is visible; `write_file` shows green `+N` / red `-N` on that
 * panel's toolbar. A running `bash` or `write_file` call pulses the panel
 * title and keeps the body open so command output / file lines can append.
 * `todo` renders each step with a status icon and
 * strikes through finished items. A finished list (every step completed or
 * cancelled) starts collapsed; click the row to expand every item.
 * A running call pulses the whole summary row left-to-right instead of a
 * spinner. Explorer links stay plain text until the call settles so the
 * mask can sweep the phrase.
 *
 * When the turn is parked on `approval-requested` (firefly_agent's HITL
 * pause, doc/api.md §6), this renders an approval card instead. Question
 * cards (`ask_question` / `kind: 'question'`) show `inputRequest.prompt`
 * as the question body. Wallet-approval cards read `inputRequest.action`
 * (falling back to the tool part when eve's projection dropped it) and
 * render the signature / typed data / transaction payload.
 * `sandbox_allow_domain` cards name the host and the agent's reason. Other
 * tool-approval cards show a backend-written prompt but skip eve's generic
 * "Approve tool call: X" string. Question cards render a radio list instead
 * of chips; arrow keys move the highlight even while the composer is
 * focused. Once the user has replied, the card collapses to a one-line
 * summary of the answer; expand it to read the question and the choice.
 */
export const ToolCallCard = memo(function ToolCallCard({
    part,
    interactive,
    isStreaming: _isStreaming,
    showPreviewButton = true,
    previewButton,
    summaryOnly = false,
    previousFileContent = null,
    onRespond,
    resolveWalletToken,
    resolveWalletRisk,
}: ToolCallCardProps) {
    const { t } = useLingui();
    const [freeformText, setFreeformText] = useState('');
    const [walletExpanded, setWalletExpanded] = useState(false);
    const [questionExpanded, setQuestionExpanded] = useState(false);
    const [todosExpanded, setTodosExpanded] = useState(false);
    const [failureExpanded, setFailureExpanded] = useState(false);

    const requestId = inputRequestId(part);
    const inputAnswer = resolveInputAnswer(part, requestId ? getStoredInputResponse(requestId) : undefined);
    const isQuestion = isQuestionInputPart(part);
    const walletApproval = isQuestion ? null : describeWalletApprovalFromPart(part);
    const isWalletHitl = Boolean(walletApproval && part.toolMetadata?.eve?.inputRequest);
    const isInputCard =
        part.state === 'approval-requested' ||
        ((isQuestion || isWalletHitl) &&
            (part.state === 'approval-responded' || part.state === 'output-available' || Boolean(inputAnswer)));

    if (isInputCard) {
        const inputRequest = part.toolMetadata?.eve?.inputRequest;
        const model = toolRowModel(part.toolName, part.input, undefined, undefined);
        const pending = part.state === 'approval-requested' && interactive && !inputAnswer;
        const questionPrompt = isQuestion ? resolveInputPrompt(part) : undefined;
        const options = inputRequest?.options ?? [];
        const sandboxDomain = isQuestion || walletApproval ? null : describeSandboxDomainApproval(part);
        const sandboxHost = sandboxDomain?.host;
        const approvalPrompt = isQuestion || walletApproval || sandboxDomain ? null : customApprovalPrompt(part);
        const walletSettledDetail =
            inputAnswer ?? (part.state === 'output-denied' ? part.approval?.reason?.trim() || t`Denied` : undefined);
        const walletDenied = part.state === 'output-denied' || inputAnswer === 'Deny';

        if (isQuestion && !pending && inputAnswer) {
            return (
                <div className="flex flex-col gap-2">
                    <button
                        type="button"
                        className="group flex h-6 w-full min-w-0 items-center text-left"
                        aria-expanded={questionExpanded}
                        data-expand-toggle=""
                        onClick={() => setQuestionExpanded((current) => !current)}
                    >
                        <span className="flex min-w-0 items-center">
                            <span className="text-second shrink-0 text-xs">{model.title}</span>
                            <ChosenAnswer layout="summary" answer={inputAnswer} />
                        </span>
                        <ToolRowExpandChevron expanded={questionExpanded} />
                    </button>
                    {questionExpanded ? (
                        <>
                            {questionPrompt ? (
                                <p className="text-main whitespace-pre-wrap text-sm leading-5">{questionPrompt}</p>
                            ) : null}
                            <ChosenAnswer layout="choice" answer={inputAnswer} />
                        </>
                    ) : null}
                </div>
            );
        }

        if (walletApproval && !pending) {
            const summary = walletApproval.summary;
            return (
                <div className="flex flex-col gap-2">
                    <button
                        type="button"
                        className="group flex h-6 w-full min-w-0 items-center text-left"
                        aria-expanded={walletExpanded}
                        data-expand-toggle=""
                        onClick={() => setWalletExpanded((current) => !current)}
                    >
                        <span className="flex min-w-0 items-center">
                            <span className="text-second shrink-0 text-xs">{model.title}</span>
                            {summary ? <ToolRowPhrase running={false}>{summary}</ToolRowPhrase> : null}
                        </span>
                        <ToolRowExpandChevron expanded={walletExpanded} />
                    </button>
                    {walletExpanded ? (
                        <WalletToolResult
                            view={walletApproval}
                            resolveToken={resolveWalletToken}
                            resolveRisk={resolveWalletRisk}
                        >
                            {walletSettledDetail ? (
                                <WalletToolResultStatus denied={walletDenied} label={walletSettledDetail} />
                            ) : null}
                        </WalletToolResult>
                    ) : null}
                </div>
            );
        }

        return (
            <div className="flex flex-col gap-2">
                <div className="flex h-6 items-center gap-1.5">
                    <span className="text-second text-xs">{model.title}</span>
                    {pending ? <span className="text-second text-xs">· {t`Needs your approval`}</span> : null}
                </div>
                {questionPrompt ? (
                    <p className="text-main whitespace-pre-wrap text-sm leading-5">{questionPrompt}</p>
                ) : null}
                {sandboxDomain ? (
                    <div className="flex flex-col gap-1">
                        <p className="text-main text-sm leading-5">
                            <Trans>
                                Allow the sandbox to reach <span className="break-all font-bold">{sandboxHost}</span>?
                            </Trans>
                        </p>
                        {sandboxDomain.reason ? (
                            <p className="text-second whitespace-pre-wrap text-xs leading-5">{sandboxDomain.reason}</p>
                        ) : null}
                    </div>
                ) : approvalPrompt ? (
                    <p className="text-main whitespace-pre-wrap text-sm leading-5">{approvalPrompt}</p>
                ) : null}
                {walletApproval ? (
                    <WalletToolResult
                        view={walletApproval}
                        resolveToken={resolveWalletToken}
                        resolveRisk={resolveWalletRisk}
                    >
                        {options.length > 0 ? (
                            <div className="grid grid-cols-2 gap-2">
                                {options.map((option) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        className={cn('rounded-xl px-3 py-2 text-sm font-bold', {
                                            'bg-danger text-primaryBottom': option.style === 'danger',
                                            'bg-main text-primaryBottom': option.style !== 'danger',
                                        })}
                                        onClick={() =>
                                            inputRequest &&
                                            onRespond({ requestId: inputRequest.requestId, optionId: option.id })
                                        }
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </WalletToolResult>
                ) : null}
                {pending ? (
                    <>
                        {isQuestion && inputRequest && options.length > 0 ? (
                            <QuestionOptionList
                                requestId={inputRequest.requestId}
                                options={options}
                                onSelect={(optionId) => onRespond({ requestId: inputRequest.requestId, optionId })}
                            />
                        ) : !walletApproval && options.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {options.map((option, index) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        className={cn('rounded-full border px-4 py-1.5 text-sm font-bold', {
                                            'border-danger bg-danger text-primaryBottom': option.style === 'danger',
                                            // First option is the primary action; the rest (e.g. Cancel) are outlined.
                                            'border-main bg-main text-primaryBottom':
                                                option.style !== 'danger' && index === 0,
                                            'border-line text-main hover:bg-lightBg':
                                                option.style !== 'danger' && index > 0,
                                        })}
                                        onClick={() =>
                                            inputRequest &&
                                            onRespond({ requestId: inputRequest.requestId, optionId: option.id })
                                        }
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                        {inputRequest?.allowFreeform ? (
                            <form
                                className="flex gap-2"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (!inputRequest || !freeformText.trim()) return;
                                    onRespond({ requestId: inputRequest.requestId, text: freeformText.trim() });
                                }}
                            >
                                <input
                                    className="border-fieldBorder text-main placeholder:text-second focus:border-fieldBorder flex-1 rounded-full border bg-transparent px-3 py-1.5 text-base outline-none focus:outline-none focus:ring-0 md:text-sm"
                                    value={freeformText}
                                    onChange={(event) => setFreeformText(event.target.value)}
                                    placeholder={t`Reply`}
                                    aria-label={t`Reply`}
                                />
                                <button
                                    type="submit"
                                    disabled={!freeformText.trim()}
                                    className={cn('rounded-full px-3 py-1.5 text-sm disabled:opacity-40', {
                                        'border-line text-main hover:bg-lightBg border font-medium disabled:hover:bg-transparent':
                                            isQuestion,
                                        'bg-lightBg text-main font-bold': !isQuestion,
                                    })}
                                >
                                    <Trans>Send</Trans>
                                </button>
                            </form>
                        ) : null}
                    </>
                ) : inputAnswer && !walletApproval ? (
                    <ChosenAnswer layout={isQuestion ? 'choice' : 'chip'} answer={inputAnswer} />
                ) : null}
            </div>
        );
    }

    const isRunning = part.state === 'input-streaming' || part.state === 'input-available';
    const isFailed = part.state === 'output-error';
    const isDenied = part.state === 'output-denied';
    const isSettledFailure = isFailed || isDenied;
    const errorText = isFailed
        ? part.errorText?.trim() || undefined
        : isDenied
          ? part.approval?.reason?.trim() || undefined
          : undefined;
    const agentInternalError = isAgentInternalToolError(errorText);
    const paintFailure = isFailed && !agentInternalError;
    const statusLabel = paintFailure ? t`Failed` : isDenied ? t`Denied` : null;
    const model = toolRowModel(
        part.toolName,
        part.input,
        part.state === 'output-available' ? part.output : undefined,
        agentInternalError ? undefined : errorText,
    );
    const failureReason = statusLabel ? toolRowFailureReason(model.errorSummary, statusLabel) : null;
    const failurePhrase = statusLabel ? (failureReason ? `${statusLabel} · ${failureReason}` : statusLabel) : null;
    const summaryHref =
        !isRunning && (!isSettledFailure || agentInternalError) && model.summaryHref?.startsWith('https://')
            ? model.summaryHref
            : null;
    const bashView =
        !summaryOnly && part.toolName === 'bash'
            ? parseBashResult(
                  part.input,
                  part.state === 'output-available' || isRunning
                      ? part.output
                      : isSettledFailure
                        ? { stderr: errorText ?? statusLabel ?? '', exitCode: 1 }
                        : undefined,
              )
            : null;
    const todoItems =
        !summaryOnly && part.toolName === 'todo'
            ? parseTodoResult(part.input, part.state === 'output-available' ? part.output : undefined)
            : null;
    const fileView =
        !summaryOnly && part.toolName === 'write_file' && !isSettledFailure
            ? parseFileWrite(
                  part.input,
                  part.state === 'output-available' ? part.output : undefined,
                  previousFileContent,
              )
            : null;
    const fileDiff =
        part.toolName === 'write_file' && part.state === 'output-available'
            ? (parseFileDiff(part.input, part.output) ?? (fileView ? fileDiffStatFromLines(fileView.lines) : null))
            : null;

    const todosFinished = todoItems !== null && areTodosFinished(todoItems);
    const inspectFailure = !summaryOnly && isSettledFailure && !agentInternalError && bashView === null;
    const showTodoList = !inspectFailure && todoItems !== null && (!todosFinished || todosExpanded);
    const failureDetail = errorText ?? statusLabel ?? '';
    const hideFailurePhrase = inspectFailure && failureExpanded;
    const showFailureTone = paintFailure && !hideFailurePhrase;
    const summaryText = hideFailurePhrase ? model.summary : (failurePhrase ?? toolRowDetail(model));
    const summaryInner = (
        <span className={cn('flex min-w-0 max-w-full items-center', isRunning ? css.pulse : undefined)}>
            <span className="text-second shrink-0 text-xs">{model.title}</span>
            {summaryText ? (
                <ToolRowPhrase running={isRunning} href={summaryHref} danger={showFailureTone}>
                    {summaryText}
                </ToolRowPhrase>
            ) : null}
            {!fileView && fileDiff ? <FileDiffStat className="ml-1.5" stat={fileDiff} /> : null}
        </span>
    );

    const hideSummaryRow = bashView !== null || (!isSettledFailure && fileView !== null);
    const expandSummary = todosFinished || inspectFailure;

    return (
        <div
            className={cn('flex flex-col', bashView ? css.bashCard : undefined)}
            data-state={isRunning ? 'running' : undefined}
        >
            {hideSummaryRow ? null : (
                <div className="flex h-6 w-full items-center gap-2">
                    <div className="flex h-6 min-w-0 flex-1 items-center">
                        {expandSummary ? (
                            <button
                                type="button"
                                className="group flex h-6 w-full min-w-0 items-center text-left"
                                aria-expanded={inspectFailure ? failureExpanded : todosExpanded}
                                data-expand-toggle=""
                                onClick={() =>
                                    inspectFailure
                                        ? setFailureExpanded((current) => !current)
                                        : setTodosExpanded((current) => !current)
                                }
                            >
                                {summaryInner}
                                <ToolRowExpandChevron expanded={inspectFailure ? failureExpanded : todosExpanded} />
                            </button>
                        ) : (
                            summaryInner
                        )}
                    </div>
                    {showPreviewButton ? previewButton : null}
                </div>
            )}

            {bashView ? (
                <BashToolResult
                    view={isSettledFailure && failurePhrase ? { ...bashView, reason: failurePhrase } : bashView}
                    running={isRunning}
                    canCollapse={isSettledFailure ? true : undefined}
                    reasonTone={paintFailure ? 'danger' : undefined}
                />
            ) : null}
            {fileView ? <CodeToolResult view={fileView} stat={fileDiff ?? undefined} running={isRunning} /> : null}
            {showTodoList && todoItems ? <TodoToolResult items={todoItems} /> : null}
            {inspectFailure && failureExpanded && failureDetail ? (
                <ToolErrorResult
                    title={model.title}
                    invocation={model.summary}
                    detail={failureDetail}
                    denied={isDenied}
                />
            ) : null}
        </div>
    );
});
