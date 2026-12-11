import '@dimensiondev/ui/ThinkingIndicator.css';

import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';

import { modelsGroup } from '#/catalog/entries/product/models.js';
import type { CatalogCategory } from '#/catalog/types.js';
import { MarkdownDemo, MarkdownStreamingDemo } from '#/components/catalog/foundation/markdown/MarkdownDemo.js';
import { ChatCommandMenuDemo } from '#/components/catalog/product/chat/ChatCommandMenuDemo.js';
import { ChatContentStateDemo } from '#/components/catalog/product/chat/ChatContentStateDemo.js';
import { ChatHistoryDrawerDemo } from '#/components/catalog/product/chat/ChatHistoryDrawerDemo.js';
import { ChatHistoryDropdownDemo } from '#/components/catalog/product/chat/ChatHistoryDropdownDemo.js';
import { ChatHistorySessionRowDemo } from '#/components/catalog/product/chat/ChatHistorySessionRowDemo.js';
import {
    ChatInputDemo,
    ChatInputEmptyDemo,
    ChatInputUploadingDemo,
} from '#/components/catalog/product/chat/ChatInputDemo.js';
import { ChatModelMenuDemo } from '#/components/catalog/product/chat/ChatModelMenuDemo.js';
import { ChatNotificationCardDemo } from '#/components/catalog/product/chat/ChatNotificationCardDemo.js';
import { ChatReadOnlyTipDemo } from '#/components/catalog/product/chat/ChatReadOnlyTipDemo.js';
import { ChatToolCallsDemo } from '#/components/catalog/product/chat/ChatToolCallsDemo.js';
import {
    BashToolResultErrorDemo,
    BashToolResultMultilineDemo,
    BashToolResultRunningDemo,
    BashToolResultStackedDemo,
    BashToolResultSuccessDemo,
    BashToolResultTruncatedDemo,
    CodeToolResultGapDemo,
    CodeToolResultNewDemo,
    CodeToolResultOneLineDemo,
    CodeToolResultRunningDemo,
    CodeToolResultUpdateDemo,
    TodoToolResultDemo,
} from '#/components/catalog/product/chat/ChatToolResultDemos.js';
import { ChatToolStateDemo } from '#/components/catalog/product/chat/ChatToolStateDemo.js';
import { ChatTurnStateDemo } from '#/components/catalog/product/chat/ChatTurnStateDemo.js';
import { ComposerToolButtonDemo } from '#/components/catalog/product/chat/ComposerToolButtonDemo.js';
import { CredentialFormDialogDemo } from '#/components/catalog/product/chat/CredentialFormDialogDemo.js';
import {
    FIREFLY_LINK_SAMPLE,
    FireflyLinkKindsDemo,
    FireflyLinkStatesDemo,
} from '#/components/catalog/product/chat/FireflyLinkDemo.js';
import {
    FollowupSuggestionsDemo,
    FollowupSuggestionsEmptyDemo,
} from '#/components/catalog/product/chat/FollowupSuggestionsDemo.js';
import { MessageActionsDemo } from '#/components/catalog/product/chat/MessageActionsDemo.js';
import { MessageQuickNavDemo } from '#/components/catalog/product/chat/MessageQuickNavDemo.js';
import { QuestionOptionListDemo } from '#/components/catalog/product/chat/QuestionOptionListDemo.js';
import {
    ReasoningMarkdownBlocksDemo,
    ReasoningMarkdownFollowDemo,
    ReasoningMarkdownOverflowDemo,
} from '#/components/catalog/product/chat/ReasoningMarkdownDemo.js';
import {
    SandboxPreviewCardBusyDemo,
    SandboxPreviewCardDemo,
    SandboxPreviewCardExpiredDemo,
    SandboxPreviewCardFormatsDemo,
} from '#/components/catalog/product/chat/SandboxPreviewCardDemo.js';
import {
    ToolCallCardAskDemo,
    ToolCallCardBashDemo,
    ToolCallCardBashErrorDemo,
    ToolCallCardBashRunningDemo,
    ToolCallCardBashStackDemo,
    ToolCallCardDeniedDemo,
    ToolCallCardErrorDemo,
    ToolCallCardEtherscanRunningDemo,
    ToolCallCardFileDemo,
    ToolCallCardFileOneLineDemo,
    ToolCallCardFileRunningDemo,
    ToolCallCardRedirectDemo,
    ToolCallCardRunningDemo,
    ToolCallCardSettledDemo,
    ToolCallCardTodoCompleteDemo,
    ToolCallCardTodoDemo,
    ToolCallCardWalletDemo,
    ToolCallCardWalletDeniedDemo,
    ToolCallCardWalletSendDemo,
    ToolCallCardWalletTypedDemo,
} from '#/components/catalog/product/chat/ToolCallCardDemo.js';
import {
    ToolFeedbackWindowRunningDemo,
    ToolFeedbackWindowSettledDemo,
    ToolFeedbackWindowSwitchingDemo,
    ToolFeedbackWindowThinkingDemo,
} from '#/components/catalog/product/chat/ToolFeedbackWindowDemo.js';
import {
    ToolResultPanelCollapsedDemo,
    ToolResultPanelOpenDemo,
    ToolResultPanelOverflowDemo,
    ToolResultPanelRunningDemo,
} from '#/components/catalog/product/chat/ToolResultPanelDemo.js';
import {
    TurnActivityExploreRunningDemo,
    TurnActivityExploreSettledDemo,
    TurnActivityLabelsDemo,
    TurnActivityRunDemo,
    TurnActivitySubgroupRunningDemo,
    TurnActivitySubgroupSettledDemo,
    TurnActivityTodoCompleteDemo,
    TurnActivityTodoDemo,
    TurnActivityWorkedDemo,
} from '#/components/catalog/product/chat/TurnActivityGroupDemo.js';
import {
    WalletToolResultApproveDemo,
    WalletToolResultDeployDemo,
    WalletToolResultLoadingDemo,
    WalletToolResultPermitDemo,
    WalletToolResultSendDemo,
    WalletToolResultSettledDemo,
    WalletToolResultSignHashDemo,
    WalletToolResultSignMessageDemo,
    WalletToolResultSignMessageSolanaDemo,
    WalletToolResultSignTxDemo,
    WalletToolResultTokenLookupDemo,
    WalletToolResultTypedDataDemo,
    WalletToolResultUnlimitedApproveDemo,
} from '#/components/catalog/product/chat/WalletToolResultDemos.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const chatCategory: CatalogCategory = {
    slug: 'chat',
    section: 'product',
    label: 'Chat',
    description: 'Assistant turn chrome extracted from apps/chat into @dimensiondev/ui.',
    entries: [
        {
            slug: 'chat-turn-states',
            title: 'Chat Turn States',
            referenceOnly: true,
            description:
                'Live AssistantMessage / UserMessage / TurnFailureNotice / ThinkingIndicator from @dimensiondev/ui — the same components apps/chat MessageList renders. Empty parts are skipped, the thinking dot shows before visible content and in the wait after tools settle, pinned after the generating turn so queued follow-ups wait below it, and HITL authorization or tool approval parks the turn. Two or more consecutive calls of the same tool become a subgroup; expanding it lists every call.',
            examples: [
                {
                    label: 'turn switch',
                    description:
                        'The six composer/thread snapshots for an in-flight turn. streaming · content expands a live same-tool subgroup; ready collapses Worked so the reply sits below a one-line summary.',
                    render: <ChatTurnStateDemo />,
                    usage: `import { AssistantMessage } from '@dimensiondev/ui/AssistantMessage';
import { UserMessage } from '@dimensiondev/ui/UserMessage';
import { TurnFailureNotice } from '@dimensiondev/ui/TurnFailureNotice';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import { hasVisibleContent, resolveStreamFailure, resolveThinkingPlacement } from '@dimensiondev/ui/turnActivity';`,
                },
                {
                    label: 'thinking / text / authorization',
                    description:
                        'Nine part states: empty vs live vs done reasoning and text, search-citation footnotes, plus OAuth required vs completed.',
                    render: <ChatContentStateDemo />,
                    usage: `part.type === 'reasoning'  // streaming empty | streaming text | done
part.type === 'text'       // empty | streaming | done
part.type === 'authorization'  // required | completed`,
                },
                {
                    label: 'tools',
                    description: 'Seven dynamic-tool states on one web_search call.',
                    render: <ChatToolStateDemo />,
                    usage: `part.state:
  'input-streaming' | 'input-available'
  | 'approval-requested' | 'approval-responded'
  | 'output-available' | 'output-error' | 'output-denied'`,
                },
            ],
        },
        {
            slug: 'chat-tool-calls',
            title: 'Chat Tool Calls',
            referenceOnly: true,
            description:
                'Live @dimensiondev/ui ToolCallCard / TurnActivityRow — the same imports apps/chat AssistantMessage uses. Isolated pages for those components are listed below. The catalog only feeds Eve-shaped parts; grouping comes from buildTurnTimeline. Remote tools stay in flight for a few seconds. Auto-play never inserts a confirmation card — pick Sign / Ask when you want one. Auto-play stops at 20 calls, then completes the turn. Two or more consecutive calls of the same tool become a subgroup; expanding it lists every call. Mixed tools stay as activity rows. Worked wraps a closed mixed run. A pending approval or question splits two runs and parks new calls until you reply. Pause only stops scheduling. Complete waits for in-flight rows, then starts a summary — the same close as the agent beginning non-tool content. Abort fails in-flight rows; Clear drops every part.',
            examples: [
                {
                    render: <ChatToolCallsDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import { buildTurnTimeline } from '@dimensiondev/ui/turnTimeline';
// apps/chat AssistantMessage.tsx uses these same imports.`,
                },
            ],
        },
        {
            slug: 'sandbox-preview-card',
            title: 'Sandbox Preview Card',
            description:
                'Live @dimensiondev/ui/SandboxPreviewCard — compact card for a sandbox site. Markdown mounts it from an @firefly/sandbox-preview comment; apps/chat also auto-lifts the last sandbox_preview result after the first text when the agent omitted a comment. The overlay button covers the card except the download control on the right; expired cards drop both.',
            examples: [
                {
                    label: 'default',
                    description: 'Click the card to open the preview. The download button sits on the right.',
                    render: <SandboxPreviewCardDemo />,
                    usage: `import { SandboxPreviewCard } from '@dimensiondev/ui/SandboxPreviewCard';

<SandboxPreviewCard title="Index" onClick={onOpen} onDownload={onDownload} />`,
                },
                {
                    label: 'formats',
                    description:
                        'Icon and subtitle follow the file name. HTML, PDF, and Markdown open in the host pane; other files open in a new tab.',
                    render: <SandboxPreviewCardFormatsDemo />,
                    usage: `<SandboxPreviewCard title="report.pdf" kind="pdf" onClick={onOpen} onDownload={onDownload} />
<SandboxPreviewCard title="README.md" kind="markdown" onClick={onOpen} onDownload={onDownload} />
<SandboxPreviewCard title="photo.png" kind="external" onClick={onOpen} onDownload={onDownload} />`,
                },
                {
                    label: 'opening',
                    description: 'Busy state while the host pane is opening.',
                    render: <SandboxPreviewCardBusyDemo />,
                    usage: `<SandboxPreviewCard title="Index" busy onDownload={onDownload} />`,
                },
                {
                    label: 'expired',
                    description: 'Dead sandbox URL — no overlay or download button, expired copy in place of Preview.',
                    render: <SandboxPreviewCardExpiredDemo />,
                    usage: `<SandboxPreviewCard title="Index" expired />`,
                },
            ],
        },
        {
            slug: 'tool-call-card',
            title: 'Tool Call Card',
            description:
                'Live @dimensiondev/ui/ToolCallCard — one tool row. Running rows pulse; settled rows mute the phrase after the name. Failed rows show Failed plus a short reason in red; denied rows show Denied without the error color. Redirect / call-again errors stay muted like a settled call (no Failed, no error panel). Click a failed row to open the result panel (invocation + full error). Bash / file / todo expand a result body unless a parent window passes summaryOnly. A settled one-line bash command or one-line file body starts collapsed; hover the panel and click the toolbar to expand. A running bash or write_file call pulses the panel title and keeps the body open. A finished todo list collapses until you click the row. Ask and wallet cards stay interactive until you reply, then collapse to a one-line summary.',
            examples: [
                {
                    label: 'running',
                    render: <ToolCallCardRunningDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={part}
  interactive
  isStreaming
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'settled',
                    render: <ToolCallCardSettledDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={part}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'error',
                    description:
                        'Failed web_fetch — Failed · Timed out in red. Click the row to inspect the URL and full error.',
                    render: <ToolCallCardErrorDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={{ ...part, state: 'output-error', errorText: 'Timed out' }}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'redirect',
                    description:
                        'web_fetch redirect / call-again is model-only. The row stays muted like a settled fetch — no Failed, no error panel.',
                    render: <ToolCallCardRedirectDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={{
    ...part,
    state: 'output-error',
    errorText: 'Request redirected to https://app.ens.domains/suji.eth. Call web_fetch again with that URL.',
  }}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'denied',
                    description: 'User refused the call. Denied stays muted; click the row to inspect.',
                    render: <ToolCallCardDeniedDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={{ ...part, state: 'output-denied', approval: { id, reason: 'Denied' } }}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'etherscan running',
                    description: 'In-flight etherscan_request — the explorer phrase pulses as plain text.',
                    render: <ToolCallCardEtherscanRunningDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={etherscanPart} interactive isStreaming onRespond={onRespond} />`,
                },
                {
                    label: 'bash running',
                    description:
                        'In-flight one-line bash — the title pulses and the body stays open so output can append.',
                    render: <ToolCallCardBashRunningDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={bashPart} interactive isStreaming onRespond={onRespond} />`,
                },
                {
                    label: 'file running',
                    description:
                        'In-flight write_file — the title pulses and the diff body stays open so new lines can append.',
                    render: <ToolCallCardFileRunningDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={writeFilePart} interactive isStreaming onRespond={onRespond} />`,
                },
                {
                    label: 'bash',
                    description:
                        'Settled one-line bash — starts collapsed. Hover the panel and click the toolbar to expand the terminal body.',
                    render: <ToolCallCardBashDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={bashPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'bash error',
                    description:
                        'Failed bash — same terminal as success, starts collapsed, Failed in the toolbar. Expand to read stderr.',
                    render: <ToolCallCardBashErrorDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={{ ...part, state: 'output-error', errorText: 'curl: (6) Could not resolve host' }}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'bash stack',
                    description: 'Consecutive bash cards sit 4px apart.',
                    render: <ToolCallCardBashStackDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<>
  <ToolCallCard part={gitStatusPart} interactive={false} isStreaming={false} onRespond={onRespond} />
  <ToolCallCard part={pnpmTestPart} interactive={false} isStreaming={false} onRespond={onRespond} />
  <ToolCallCard part={lsPart} interactive={false} isStreaming={false} onRespond={onRespond} />
</>`,
                },
                {
                    label: 'file',
                    description:
                        'write_file update with more than one diff line — the body stays open. +N/−N stay on the title bar.',
                    render: <ToolCallCardFileDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={writeFilePart}
  interactive={false}
  isStreaming={false}
  previousFileContent={previous}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'file one-line',
                    description:
                        'A one-line write starts collapsed. Hover the panel and click the toolbar to expand the diff.',
                    render: <ToolCallCardFileOneLineDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={oneLineWritePart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'todo',
                    description: 'Open items stay visible so remaining work is obvious.',
                    render: <ToolCallCardTodoDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={todoPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'todo complete',
                    description:
                        'When every step is completed or cancelled, the list collapses. Click the row to expand every item.',
                    render: <ToolCallCardTodoCompleteDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={completedTodoPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'ask question',
                    description: 'Reply to collapse to Ask Question · answer. Click the row to expand.',
                    render: <ToolCallCardAskDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={askPart}
  interactive
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'wallet sign',
                    description: 'Sign a plain message. Approve or Deny inside the card.',
                    render: <ToolCallCardWalletDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard
  part={signMessagePart}
  interactive
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'wallet typed data',
                    description: 'EIP-712 payload in the card body.',
                    render: <ToolCallCardWalletTypedDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={signTypedDataPart} interactive isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'wallet send',
                    description: 'Human-readable token amount (1 USDC), not a bigint string.',
                    render: <ToolCallCardWalletSendDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={sendTransactionPart} interactive isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'wallet denied',
                    render: <ToolCallCardWalletDeniedDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={deniedPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
            ],
        },
        {
            slug: 'tool-feedback-window',
            title: 'Tool Feedback Window',
            description:
                'Live @dimensiondev/ui/ToolFeedbackWindow — a one-line sliding slot for a featured tool or Thinking…. Isolated from turn grouping; same-tool subgroups expand to list every call instead.',
            examples: [
                {
                    label: 'switching',
                    description:
                        'A new featured call of the same tool pushes the previous line up until it leaves the window.',
                    render: <ToolFeedbackWindowSwitchingDemo />,
                    usage: `import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';

<ToolFeedbackWindow
  part={part}
  interactive
  isStreaming
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'running',
                    render: <ToolFeedbackWindowRunningDemo />,
                    usage: `import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';

<ToolFeedbackWindow
  part={part}
  interactive
  isStreaming
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'settled',
                    description: 'A finished call still sits in the subgroup window.',
                    render: <ToolFeedbackWindowSettledDemo />,
                    usage: `import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';

<ToolFeedbackWindow
  part={part}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
                {
                    label: 'thinking',
                    description: 'Streaming reasoning features Thinking… on the live window until the next tool joins.',
                    render: <ToolFeedbackWindowThinkingDemo />,
                    usage: `import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';

<ToolFeedbackWindow
  part={{ type: 'reasoning', state: 'streaming', text: 'Need another lookup.' }}
  interactive={false}
  isStreaming
  onRespond={onRespond}
/>`,
                },
            ],
        },
        {
            slug: 'turn-activity-group',
            title: 'Turn Activity Group',
            description:
                'Live @dimensiondev/ui/TurnActivityGroup — Worked and subgroups (two or more consecutive calls of the same tool). Expanding a same-tool subgroup lists every call. Mixed-kind groups stay as activity rows. File writes and bash never nest as Edit N files / Ran N commands. A group of one other tool is the card itself.',
            examples: [
                {
                    label: 'worked',
                    description:
                        'Same-tool subgroup under Worked lists both searches after settle. Writes stay unwrapped — not "Edit N files".',
                    render: <TurnActivityWorkedDemo />,
                    usage: `import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityRow kind="worked" running={false} count={3} fileCount={1} thinkEffort={null} durationMs={12400} startMs={undefined} defaultExpanded>
  <TurnActivityGroupRow group={subgroup} defaultExpanded>
    <ToolCallCard part={searchA} interactive={false} isStreaming={false} onRespond={onRespond} />
    <ToolCallCard part={searchB} interactive={false} isStreaming={false} onRespond={onRespond} />
  </TurnActivityGroupRow>
  <ToolCallCard part={writeFilePart} interactive={false} isStreaming={false} previousFileContent={previous} onRespond={onRespond} />
</TurnActivityRow>`,
                },
                {
                    label: 'subgroup running',
                    description:
                        'Two consecutive web_search calls. Expanding the subgroup lists every call, including the one still in flight.',
                    render: <TurnActivitySubgroupRunningDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={runningSubgroup} defaultExpanded>
  <ToolCallCard part={searchA} interactive isStreaming onRespond={onRespond} />
  <ToolCallCard part={searchB} interactive isStreaming onRespond={onRespond} />
</TurnActivityGroupRow>`,
                },
                {
                    label: 'subgroup settled',
                    description: 'The same cluster after both calls finish — expanding still lists every call.',
                    render: <TurnActivitySubgroupSettledDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={settledSubgroup} defaultExpanded>
  <ToolCallCard part={searchA} interactive={false} isStreaming={false} onRespond={onRespond} />
  <ToolCallCard part={searchB} interactive={false} isStreaming={false} onRespond={onRespond} />
</TurnActivityGroupRow>`,
                },
                {
                    label: 'explore running',
                    description: 'Mixed tools in one explore group stay as cards — not a subgroup, so no Tool window.',
                    render: <TurnActivityExploreRunningDemo />,
                    usage: `import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={runningExploreGroup} defaultExpanded>
  <ToolCallCard part={searchPart} interactive isStreaming onRespond={onRespond} />
  <ToolCallCard part={quotePart} interactive isStreaming onRespond={onRespond} />
</TurnActivityGroupRow>`,
                },
                {
                    label: 'explore settled',
                    description:
                        'Mixed tools stay as cards. Settled groups drop the separator dot and mute the duration.',
                    render: <TurnActivityExploreSettledDemo />,
                    usage: `import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={settledExploreGroup} defaultExpanded>
  {toolCards}
</TurnActivityGroupRow>`,
                },
                {
                    label: 'run',
                    description:
                        'Consecutive bash calls stay unwrapped — not "Ran N commands". The panels stack with a 4px gap.',
                    render: <TurnActivityRunDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={gitStatusPart} interactive={false} isStreaming={false} onRespond={onRespond} />
<ToolCallCard part={pnpmTestPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'todo',
                    description: 'A single todo update is the card itself. Open items stay visible.',
                    render: <TurnActivityTodoDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={todoPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'todo complete',
                    description: 'A finished list collapses on the card. Click the row to expand every item.',
                    render: <TurnActivityTodoCompleteDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={completedTodoPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'other kinds',
                    description:
                        'One-line labels for think / preview / market / chain / trade / social / wallet / skill.',
                    render: <TurnActivityLabelsDemo />,
                    usage: `import { TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityRow kind="think" running={false} count={1} fileCount={0} thinkEffort="high" durationMs={3200} startMs={undefined} />
<TurnActivityRow kind="chain" running={false} count={2} fileCount={0} thinkEffort={null} durationMs={5400} startMs={undefined} etherscanCount={2} />`,
                },
            ],
        },
        {
            slug: 'firefly-link',
            title: 'Firefly Link',
            description:
                'Live @dimensiondev/ui/FireflyLink. The agent writes ordinary markdown links to firefly.social pages, so Telegram and other plain clients still show a working link. In Firefly chat (Markdown fireflyLinks, on in AssistantMessage), a link whose URL matches a Firefly page (post, profile, wallet, prediction event or trader, token, perps, tx, club, article, search, prediction category) becomes an inline chip: icon + the entity name fetched from Firefly once it scrolls into view, with the link text as the fallback. Hovering a profile or club chip opens the same card as a profile mention on the site; when the reply also includes that profile or channel card, the hover shows it. Other HTTP(S) body links stay plain text; search citations render as source capsules. Route inventory: #10905.',
            examples: [
                {
                    label: 'agent reply',
                    description:
                        'Plain markdown links. Firefly URLs become entity chips; other sites stay plain text links.',
                    render: <MarkdownDemo source={FIREFLY_LINK_SAMPLE} fireflyLinks />,
                    usage: `<Markdown fireflyLinks>{'[Vitalik Buterin](https://firefly.social/profile/farcaster/vitalik.eth) is betting on …'}</Markdown>`,
                },
                {
                    label: 'off',
                    description: 'Same source without fireflyLinks (the default): ordinary links.',
                    render: <MarkdownDemo source={FIREFLY_LINK_SAMPLE} />,
                    usage: `<Markdown>{source}</Markdown>`,
                },
                {
                    label: 'streaming',
                    description: 'A half-written link stays text until its URL is complete, then becomes a chip.',
                    render: <MarkdownStreamingDemo source={FIREFLY_LINK_SAMPLE} fireflyLinks />,
                    usage: `<Markdown streaming fireflyLinks>{text}</Markdown>`,
                },
                {
                    label: 'kinds',
                    description:
                        'One live chip per kind. Lens and X have no anonymous lookup yet and keep the link text.',
                    render: <FireflyLinkKindsDemo />,
                    usage: `import { FireflyLink, parseFireflyLinkUrl } from '@dimensiondev/ui/FireflyLink';

const target = parseFireflyLinkUrl('https://firefly.social/token/cex/ethereum');
<FireflyLink target={target} label="ETH" />`,
                },
                {
                    label: 'states',
                    description:
                        'Pass display to skip the fetch. Pending shimmers the link text; a failed or missing lookup keeps it, still clickable. Without link text the label comes from the URL.',
                    render: <FireflyLinkStatesDemo />,
                    usage: `<FireflyLink target={target} label="Vitalik" display={{ primary: 'Vitalik Buterin', secondary: '@vitalik.eth', image }} />
<FireflyLink target={target} label="Vitalik" display={null} pending />`,
                },
            ],
        },
        {
            slug: 'reasoning-markdown',
            title: 'Reasoning Markdown',
            description:
                'Live @dimensiondev/ui/ReasoningMarkdown — compact markdown for assistant thinking. Block tags stay (headings, lists, paragraphs); size and color flatten to text-xs / text-third. No border or background. Content taller than 240px scrolls; pass follow to pin the viewport to the tail while the source grows.',
            examples: [
                {
                    label: 'blocks',
                    description: 'Headings, lists, and paragraphs share one size and tertiary color.',
                    render: <ReasoningMarkdownBlocksDemo />,
                    usage: `import { ReasoningMarkdown } from '@dimensiondev/ui/ReasoningMarkdown';

<ReasoningMarkdown>{text}</ReasoningMarkdown>`,
                },
                {
                    label: 'overflow',
                    description: 'Past 240px the body becomes a scroller. Starts at the top when follow is off.',
                    render: <ReasoningMarkdownOverflowDemo />,
                    usage: `import { ReasoningMarkdown } from '@dimensiondev/ui/ReasoningMarkdown';

<ReasoningMarkdown>{longText}</ReasoningMarkdown>`,
                },
                {
                    label: 'follow',
                    description: 'While the source is still growing, follow keeps the newest line in view.',
                    render: <ReasoningMarkdownFollowDemo />,
                    usage: `import { ReasoningMarkdown } from '@dimensiondev/ui/ReasoningMarkdown';

<ReasoningMarkdown follow>{streamingText}</ReasoningMarkdown>`,
                },
            ],
        },
        {
            slug: 'question-option-list',
            title: 'Question Option List',
            description:
                'Live @dimensiondev/ui/QuestionOptionList — suggested answers on an Ask Question card. Options stay text-second until highlighted or selected. Arrow keys move the highlight; Enter confirms when the composer is empty. A Deny option uses style="danger".',
            examples: [
                {
                    render: <QuestionOptionListDemo />,
                    usage: `import { QuestionOptionList } from '@dimensiondev/ui/QuestionOptionList';

<QuestionOptionList
  requestId={requestId}
  options={[
    { id: 'okx', label: 'OKX' },
    { id: 'uniswap', label: 'Uniswap' },
    { id: 'other', label: 'Somewhere else' },
  ]}
  onSelect={onSelect}
/>

<QuestionOptionList
  requestId={requestId}
  options={[
    { id: 'approve', label: 'Approve' },
    { id: 'deny', label: 'Deny', style: 'danger' },
  ]}
  onSelect={onSelect}
/>`,
                },
            ],
        },
        {
            slug: 'tool-result-panel',
            title: 'Tool Result Panel',
            description:
                'Live @dimensiondev/ui/ToolResultPanel — shared chrome for bash and code tool results. Title toolbar, wrap menu, and a collapsible body. The body starts at half of its cap; hover the body for a bottom fade and down arrow, then click to grow to twice the cap (or the content height when shorter). Hover swaps the lead icon for a caret; click the toolbar to expand a one-line start. Wrap stays in layout when collapsed so the bar height does not jump. BashToolResult and CodeToolResult compose this panel.',
            examples: [
                {
                    label: 'collapsed',
                    description: 'canCollapse — starts on the title. Hover and click the toolbar to expand.',
                    render: <ToolResultPanelCollapsedDemo />,
                    usage: `import { ToolResultPanel, ToolResultPanelBody } from '@dimensiondev/ui/ToolResultPanel';

<ToolResultPanel canCollapse icon={icon} title="echo hello" reason="Shared panel chrome">
  {(wrap) => <ToolResultPanelBody wrap={wrap}>{lines}</ToolResultPanelBody>}
</ToolResultPanel>`,
                },
                {
                    label: 'open',
                    description:
                        'Without canCollapse the body stays open. trailing sits after the title (for example +N/−N).',
                    render: <ToolResultPanelOpenDemo />,
                    usage: `import { ToolResultPanel, ToolResultPanelBody } from '@dimensiondev/ui/ToolResultPanel';

<ToolResultPanel icon={icon} title="notes.md" reason="Stays open" trailing={stat}>
  {(wrap) => <ToolResultPanelBody wrap={wrap}>{lines}</ToolResultPanelBody>}
</ToolResultPanel>`,
                },
                {
                    label: 'running',
                    description: 'compact + running — tighter stack spacing, pulsing title, body stays open.',
                    render: <ToolResultPanelRunningDemo />,
                    usage: `import { ToolResultPanel, ToolResultPanelBody } from '@dimensiondev/ui/ToolResultPanel';

<ToolResultPanel compact running canCollapse icon={icon} title="pnpm test">
  {(wrap) => <ToolResultPanelBody wrap={wrap}>{lines}</ToolResultPanelBody>}
</ToolResultPanel>`,
                },
                {
                    label: 'overflow',
                    description:
                        'Tall body starts at half cap. Hover the body for the fade and arrow; click to expand to 2× (or content height).',
                    render: <ToolResultPanelOverflowDemo />,
                    usage: `import { ToolResultPanel, ToolResultPanelBody } from '@dimensiondev/ui/ToolResultPanel';

<ToolResultPanel icon={icon} title="constants.ts">
  {(wrap) => <ToolResultPanelBody wrap={wrap}>{lines}</ToolResultPanelBody>}
</ToolResultPanel>`,
                },
            ],
        },
        {
            slug: 'bash-tool-result',
            title: 'Bash Tool Result',
            description:
                'Live @dimensiondev/ui/BashToolResult — compact terminal for a bash tool call, composed on ToolResultPanel. ToolCallCard builds this view from the Eve bash input/output; the catalog feeds the view directly. Pass running to pulse the title and keep the body open while the command is in flight. A settled one-line command starts collapsed; hover the panel and click the toolbar to expand. Multiline commands stay open.',
            examples: [
                {
                    label: 'running',
                    description:
                        'The title pulses and the body stays open so stdout can append. A settled one-line command starts collapsed.',
                    render: <BashToolResultRunningDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult running view={{ command, title, language: 'bash', reason: null, stdout: '', stderr: '', exitCode: null, truncated: false }} />`,
                },
                {
                    label: 'success',
                    description: 'One-line command starts collapsed. Hover the panel and click the toolbar to expand.',
                    render: <BashToolResultSuccessDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult
  view={{
    command: 'git status --short',
    title: 'git status --short',
    language: 'bash',
    reason: 'See dirty files',
    stdout,
    stderr: '',
    exitCode: 0,
    truncated: false,
  }}
/>`,
                },
                {
                    label: 'failed',
                    description: 'One-line command starts collapsed. Hover the panel and click the toolbar to expand.',
                    render: <BashToolResultErrorDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult
  view={{
    command: 'ls /missing',
    title: 'ls /missing',
    language: 'bash',
    reason: null,
    stdout: '',
    stderr: 'ls: /missing: No such file or directory',
    exitCode: 1,
    truncated: false,
  }}
/>`,
                },
                {
                    label: 'truncated',
                    description: 'One-line command starts collapsed. Expand to see the truncated output footer.',
                    render: <BashToolResultTruncatedDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult view={{ ...view, truncated: true }} />`,
                },
                {
                    label: 'multiline',
                    description: 'A heredoc stays expanded — only one-line commands start collapsed.',
                    render: <BashToolResultMultilineDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult view={{ command: "python3 - <<'PY'\\nprint(1)\\nPY", title, language: 'python', reason, stdout, stderr: '', exitCode: 0, truncated: false }} />`,
                },
                {
                    label: 'stacked',
                    description: 'Consecutive bash panels sit 4px apart.',
                    render: <BashToolResultStackedDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<>
  <BashToolResult view={gitStatusView} />
  <BashToolResult view={pnpmTestView} />
  <BashToolResult view={lsMissingView} />
</>`,
                },
            ],
        },
        {
            slug: 'code-tool-result',
            title: 'Code Tool Result',
            description:
                'Live @dimensiondev/ui/CodeToolResult — compact diff card for write_file, composed on ToolResultPanel. Wrap / unwrap is in a header overflow menu. ToolCallCard builds this view with parseFileWrite. Pass running to pulse the title and keep the body open while lines append. A settled one-line body starts collapsed; hover the panel and click the toolbar to expand. Multiline diffs stay open.',
            examples: [
                {
                    label: 'running',
                    description: 'The title pulses and the body stays open so new lines can append.',
                    render: <CodeToolResultRunningDemo />,
                    usage: `import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';

<CodeToolResult running view={view} />`,
                },
                {
                    label: 'one-line',
                    description:
                        'A single-line write starts collapsed. Hover the panel and click the toolbar to expand.',
                    render: <CodeToolResultOneLineDemo />,
                    usage: `import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';

<CodeToolResult
  view={{
    title: 'VERSION',
    path: '/workspace/VERSION',
    language: 'plaintext',
    reason: 'Bump version',
    lines: [{ kind: 'add', text: '1.4.0' }],
  }}
/>`,
                },
                {
                    label: 'new file',
                    description: 'More than one line stays expanded.',
                    render: <CodeToolResultNewDemo />,
                    usage: `import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';
import { parseFileWrite } from '@dimensiondev/ui/parseFileWrite';

const view = parseFileWrite({ filePath, content }, { existed: false, path: filePath });
if (view) return <CodeToolResult view={view} />;`,
                },
                {
                    label: 'update',
                    description: 'Only the changed lines, colored as a diff.',
                    render: <CodeToolResultUpdateDemo />,
                    usage: `import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';
import { parseFileWrite } from '@dimensiondev/ui/parseFileWrite';

const view = parseFileWrite(input, output, previousFileContent);
if (view) return <CodeToolResult view={view} />;`,
                },
                {
                    label: 'gap',
                    description: 'Disconnected hunks insert a ··· marker.',
                    render: <CodeToolResultGapDemo />,
                    usage: `import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';

<CodeToolResult
  view={{
    title: 'toolRowModel.ts',
    path,
    language: 'typescript',
    reason: 'Rename two titles',
    lines: [
      { kind: 'delete', text: oldLine },
      { kind: 'add', text: newLine },
      { kind: 'gap', text: '···' },
      { kind: 'delete', text: otherOld },
      { kind: 'add', text: otherNew },
    ],
  }}
/>`,
                },
            ],
        },
        {
            slug: 'todo-tool-result',
            title: 'Todo Tool Result',
            description:
                'Live @dimensiondev/ui/TodoToolResult — checklist for a todo tool call. Completed and cancelled steps are struck through; pending and in-progress stay live.',
            examples: [
                {
                    render: <TodoToolResultDemo />,
                    usage: `import { TodoToolResult } from '@dimensiondev/ui/TodoToolResult';

<TodoToolResult
  items={[
    { content: 'Look up ETH quote', status: 'completed' },
    { content: 'Check wallet allowance', status: 'completed' },
    { content: 'Draft the swap plan', status: 'in_progress' },
    { content: 'Ask which venue to use', status: 'pending' },
    { content: 'Skip the old venue', status: 'cancelled' },
  ]}
/>`,
                },
            ],
        },
        {
            slug: 'wallet-tool-result',
            title: 'Wallet Tool Result',
            description:
                'Live @dimensiondev/ui/WalletToolResult — compact card for Firefly wallet HITL. Transaction calldata is classified (native send, ERC-20 transfer/approve, deploy, contract call) so each kind gets its own layout. Unknown tokens and future risking load inside the card. Approve / Deny live in children.',
            examples: [
                {
                    label: 'sign message',
                    description: 'Plain EVM message with Approve / Deny.',
                    render: <WalletToolResultSignMessageDemo />,
                    usage: `import { WalletToolResult } from '@dimensiondev/ui/WalletToolResult';
import { describeWalletApproval } from '@dimensiondev/ui/walletApproval';

const view = describeWalletApproval({
  toolName: 'firefly_wallet_sign_message',
  input: { chain: 'evm', message: 'Sign in to example.com' },
});
if (view) return <WalletToolResult view={view}>{buttons}</WalletToolResult>;`,
                },
                {
                    label: 'sign message · solana',
                    render: <WalletToolResultSignMessageSolanaDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_sign_message',
  input: { chain: 'solana', message },
});`,
                },
                {
                    label: 'sign hash',
                    description: 'A bare 32-byte hash is not readable text — the card leads with a warning.',
                    render: <WalletToolResultSignHashDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_sign_message',
  input: { chain: 'evm', message: opaqueHash },
});`,
                },
                {
                    label: 'typed data',
                    description: 'EIP-712 Mail payload.',
                    render: <WalletToolResultTypedDataDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_sign_typed_data',
  input: { typed_data: mail },
});`,
                },
                {
                    label: 'permit',
                    description: 'Permit is a spending authorization, not a plain message.',
                    render: <WalletToolResultPermitDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_sign_typed_data',
  input: { typed_data: permit },
});`,
                },
                {
                    label: 'send tx',
                    description: 'ERC-20 transfer: token mark, amount, and recipient.',
                    render: <WalletToolResultSendDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_send_transaction',
  input: usdcTransfer,
});`,
                },
                {
                    label: 'sign tx',
                    description: 'Signed but not broadcast. Anyone holding the signature can send it later.',
                    render: <WalletToolResultSignTxDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_sign_transaction',
  input: sepoliaSend,
});`,
                },
                {
                    label: 'approve',
                    description: 'ERC-20 approve: token details and the allowance amount.',
                    render: <WalletToolResultApproveDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_send_transaction',
  input: usdcApprove,
});`,
                },
                {
                    label: 'unlimited approve',
                    description: 'ERC-20 approve(max) leads with the unlimited-spend warning.',
                    render: <WalletToolResultUnlimitedApproveDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_send_transaction',
  input: unlimitedApprove,
});`,
                },
                {
                    label: 'deploy',
                    description: 'No `to` (or a zero address) plus calldata is a contract creation.',
                    render: <WalletToolResultDeployDemo />,
                    usage: `const view = describeWalletApproval({
  toolName: 'firefly_wallet_send_transaction',
  input: { chain_id: 1, data: bytecode },
});`,
                },
                {
                    label: 'loading',
                    description: 'While token metadata or risking is fetched, the card body is a loading state.',
                    render: <WalletToolResultLoadingDemo />,
                    usage: `<WalletToolResult view={view} loading />`,
                },
                {
                    label: 'token lookup',
                    description: 'Unknown ERC-20: the card loads, then fills in name, symbol, and decimals.',
                    render: <WalletToolResultTokenLookupDemo />,
                    usage: `<WalletToolResult view={view} resolveToken={resolveToken} />`,
                },
                {
                    label: 'settled',
                    description:
                        'After Approve or Deny, the choice chip sits in the card footer with a check or close icon.',
                    render: <WalletToolResultSettledDemo />,
                    usage: `import { WalletToolResult, WalletToolResultStatus } from '@dimensiondev/ui/WalletToolResult';

<WalletToolResult view={view}>
  <WalletToolResultStatus denied={false} label="Approve" />
</WalletToolResult>`,
                },
            ],
        },
        {
            slug: 'followup-suggestions',
            title: 'Followup Suggestions',
            description:
                'Live @dimensiondev/ui/FollowupSuggestions — a list of follow-ups the user could say next, rendered under a settled reply, below MessageActions. Renders nothing for an empty list — apps/chat hides the row entirely when the agent has nothing to suggest, or while the reply is still streaming.',
            examples: [
                {
                    label: 'default',
                    render: <FollowupSuggestionsDemo />,
                    usage: `import { FollowupSuggestions } from '@dimensiondev/ui/FollowupSuggestions';

<FollowupSuggestions
  suggestions={suggestions}
  onSelect={(suggestion) => sendFollowup(suggestion)}
/>`,
                },
                {
                    label: 'empty',
                    description: 'No suggestions for this reply — the component renders nothing.',
                    render: <FollowupSuggestionsEmptyDemo />,
                    usage: `<FollowupSuggestions suggestions={[]} onSelect={onSelect} />
// -> null`,
                },
            ],
        },
        {
            slug: 'credential-form-dialog',
            title: 'Credential Form Dialog',
            referenceOnly: true,
            description:
                'apps/chat CredentialFormDialog — CEX API-key form (OKX shown here) on the shared @dimensiondev/ui Modal. The panel uses bg-bgModal so the surface is opaque, with no dim overlay. Click Open for the live dialog; the inline card is the same chrome without the portal.',
            examples: [
                {
                    render: <CredentialFormDialogDemo />,
                    usage: `import { Modal } from '@dimensiondev/ui/Modal';

<Modal
  open={provider !== null}
  onClose={onClose}
  className="w-[calc(100%-40px)] text-left md:w-[420px]"
  title={info.label}
  enableClose
  enableBackdrop={false}
>
  <form className="flex flex-col gap-4 text-left">
    <p className="text-xs text-second">
      Only you can use these keys. They are never shown again after they are saved.
    </p>
    {/* Key / Secret / Passphrase */}
  </form>
</Modal>`,
                },
            ],
        },
        {
            slug: 'chat-history-drawer',
            title: 'Chat History Drawer',
            description:
                'Live @dimensiondev/ui/ChatHistoryDrawer — right-side history panel used by apps/web and apps/chat. Click Open history; rows group by pin/recency. Archived threads are listed in the chat Settings modal instead. Data fetching stays in each app.',
            examples: [
                {
                    render: <ChatHistoryDrawerDemo />,
                    usage: `import { ChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';

<ChatHistoryDrawer
  open={open}
  onClose={onClose}
  onNewChat={onNewChat}
  sessions={sessions}
  activeSessionId={activeId}
  onSelect={onSelect}
  onRename={onRename}
  onPin={onPin}
  onArchive={onArchive}
  onDelete={onDelete}
/>`,
                },
                {
                    label: 'empty',
                    description:
                        'No threads yet, with the Chats and Telegram tabs apps/chat shows. Each list has its own spot at md (120×96): an empty conversation for Chats, a paper plane for Telegram.',
                    render: <ChatHistoryDrawerDemo empty />,
                    usage: `<ChatHistoryDrawer open={open} onClose={onClose} onNewChat={onNewChat} sessions={[]} telegramTab />`,
                },
                {
                    label: 'blank chat',
                    description:
                        'The open thread is a blank chat the server has no row for yet. The Chats tab pins a local New chat row above the list, marked active; selecting it closes the drawer. Pick another thread and reopen to see it go away.',
                    render: <ChatHistoryDrawerDemo blank />,
                    usage: `<ChatHistoryDrawer
  open={open}
  onClose={onClose}
  onNewChat={onNewChat}
  sessions={sessions}
  activeSessionId={activeId}
  isBlankChatActive={activeId === null}
  onSelect={onSelect}
  onRename={onRename}
  onPin={onPin}
  onArchive={onArchive}
  onDelete={onDelete}
/>`,
                },
            ],
        },
        {
            slug: 'chat-history-session-row',
            title: 'Chat History Session Row',
            description:
                'Live @dimensiondev/ui/ChatHistorySessionRow — one history row with hover pin/ellipsis, inline rename, and a streaming state. Click a row to select it; hover a non-active row for Pin / Rename / Archive / Delete.',
            examples: [
                {
                    render: <ChatHistorySessionRowDemo />,
                    usage: `import { ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';

<ChatHistorySessionRow
  session={session}
  isActive={session.sessionId === activeId}
  onSelect={onSelect}
  onRename={onRename}
  onPin={onPin}
  onArchive={onArchive}
  onDelete={onDelete}
/>`,
                },
            ],
        },
        {
            slug: 'chat-history-dropdown',
            title: 'Chat History Dropdown',
            description:
                'Live @dimensiondev/ui/ChatHistoryDropdown — Rename / Archive / Delete menu used by ChatHistorySessionRow.',
            examples: [
                {
                    render: <ChatHistoryDropdownDemo />,
                    usage: `import { ChatHistoryDropdown } from '@dimensiondev/ui/ChatHistoryDropdown';

<ChatHistoryDropdown onRename={onRename} onArchive={onArchive} onDelete={onDelete} />`,
                },
            ],
        },
        {
            slug: 'chat-command-menu',
            title: 'Chat Command Menu',
            description:
                'Live @dimensiondev/ui/ChatCommandMenu — slash-command overlay anchored above the composer. Hover a row to highlight it.',
            examples: [
                {
                    render: <ChatCommandMenuDemo />,
                    usage: `import { ChatCommandMenu } from '@dimensiondev/ui/ChatCommandMenu';

<ChatCommandMenu
  heading="Commands"
  tip="Press Tab to select the highlighted command"
  commands={commands}
  highlightedIndex={highlightedIndex}
  onHover={setHighlightedIndex}
  onSelect={handleSelect}
/>`,
                },
            ],
        },
        {
            slug: 'chat-model-menu',
            title: 'Chat Model Menu',
            description:
                'Live @dimensiondev/ui/ChatModelMenu — model picker used by apps/chat. Options (label, description, icon) are injected by the caller.',
            examples: [
                {
                    render: <ChatModelMenuDemo />,
                    usage: `import { ChatModelMenu } from '@dimensiondev/ui/ChatModelMenu';

<ChatModelMenu
  options={options}
  selectedId={selectedId}
  onSelect={onSelect}
/>`,
                },
            ],
        },
        {
            slug: 'chat-input',
            title: 'Chat Input',
            description:
                'Live @dimensiondev/ui/ChatInput — the chat composer apps/chat renders: image strip, textarea, attach / commands / model, and send or stop. While the agent is busy the action is Stop, and only a click stops; Enter neither sends nor stops, and the draft stays until the turn ends.',
            examples: [
                {
                    label: 'busy',
                    render: <ChatInputDemo />,
                    usage: `import { ChatInput } from '@dimensiondev/ui/ChatInput';

<ChatInput
  value={value}
  onChange={setValue}
  attachments={attachments}
  onRemoveAttachment={onRemoveAttachment}
  onAddFiles={onAddFiles}
  isBusy={isBusy}
  onSend={onSend}
  onStop={onStop}
  commands={commands}
  onSelectCommand={onSelectCommand}
  modelSelector={modelSelector} // omit to hide the model selector
/>`,
                },
                {
                    label: 'empty',
                    description:
                        'New chat — transparent fill, no commands, send stays disabled until there is content.',
                    render: <ChatInputEmptyDemo />,
                    usage: `<ChatInput filled={false} value="" onChange={onChange} isBusy={false} onSend={onSend} modelSelector={modelSelector} />`,
                },
                {
                    label: 'uploading',
                    description:
                        'Files upload as they are added: progress, then processing while the server stores them, or failed with a retry. Send stays disabled until every file is ready.',
                    render: <ChatInputUploadingDemo />,
                    usage: `<ChatInput
  value={value}
  onChange={onChange}
  attachments={[{ id, previewUrl, filename, upload: { status: 'uploading', progress: 0.42 } }]}
  onRetryAttachment={onRetryAttachment}
  sendDisabled={hasUnfinishedUploads}
  onSend={onSend}
/>`,
                },
            ],
        },
        {
            slug: 'message-quick-nav',
            title: 'Message Quick Nav',
            description:
                'Live @dimensiondev/ui/MessageQuickNav — desktop tick rail that expands into a jump list of user questions. Hover the rail (viewport ≥ md) to expand.',
            examples: [
                {
                    render: <MessageQuickNavDemo />,
                    usage: `import { MessageQuickNav } from '@dimensiondev/ui/MessageQuickNav';

<MessageQuickNav turns={turns} activeIndex={activeIndex} onJump={onJump} />`,
                },
            ],
        },
        {
            slug: 'message-actions',
            title: 'Message Actions',
            description:
                'Live @dimensiondev/ui/MessageActions — icon-button row under a settled chat message; copy toggles to a check icon for 1s. copyLabel and copiedLabel are required. Reload (when provided) is first, then copy, then share, then like and dislike: picking one hides the other and fills its icon; clicking it again clears the choice. With onFeedbackComment and dislikeReasons, 👎 opens a dense reason menu (presets plus a free-text row); confirming a reason or submitting the box fires onFeedbackComment once for PUT { rating: "dislike", comment }. Closing the menu without a reason sends no rating.',
            examples: [
                {
                    render: (
                        <Swatch label="default">
                            <MessageActionsDemo />
                        </Swatch>
                    ),
                    usage: `import { MessageActions } from '@dimensiondev/ui/MessageActions';

<MessageActions
    text={messageText}
    copyLabel="Copy"
    copiedLabel="Copied"
    shareLabel="Share"
    reloadLabel="Reload"
    likeLabel="Good response"
    dislikeLabel="Bad response"
    dislikeReasons={dislikeReasons}
    dislikeCommentPlaceholder="Tell us more"
    onReload={onReload}
    onShare={onShare}
    onFeedback={onFeedback}
    onFeedbackComment={onFeedbackComment}
/>`,
                },
            ],
        },
        {
            slug: 'composer-tool-button',
            title: 'Composer Tool Button',
            description:
                'Live @dimensiondev/ui/ComposerToolButton — a single DM composer toolbar entry (media, GIF, and future input actions).',
            examples: [
                {
                    render: <ComposerToolButtonDemo />,
                    usage: `import { ComposerToolButton } from '@dimensiondev/ui/ComposerToolButton';

<ComposerToolButton icon={<GalleryIcon className="size-5" />} label="Attach media" onClick={openMediaPicker} />`,
                },
            ],
        },
        {
            slug: 'chat-notification-card',
            title: 'Chat Notification Card',
            description:
                'Live @dimensiondev/ui/ChatNotificationCard — ChatGPT-style card the host raises when an agent turn finishes off-screen: app icon, conversation name, two-line reply preview, dismiss control. Presentational only; the host wires navigation and dismissal.',
            examples: [
                {
                    render: <ChatNotificationCardDemo />,
                    usage: `import { ChatNotificationCard } from '@dimensiondev/ui/ChatNotificationCard';

<ChatNotificationCard
  icon={<AppAvatar />}
  title="数字确认"
  body="收到，123123 😀"
  dismissLabel="Close"
  onOpen={() => router.push(\`/chat/\${sessionId}\`)}
  onClose={() => closeSnackbar(id)}
/>`,
                },
            ],
        },
        {
            slug: 'chat-read-only-tip',
            title: 'Chat Read-Only Tip',
            description:
                'Live @dimensiondev/ui/ChatReadOnlyTip — one-line notice next to the chat composer: the tip under a read-only thread (archived, Telegram, shared snapshots), and also the usage reminder above the composer (`tone="warn"`, with an optional trailing `action` such as a dismiss button). Not a card; the host supplies the copy, optional icon and action.',
            examples: [
                {
                    render: <ChatReadOnlyTipDemo />,
                    usage: `import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';

<ChatReadOnlyTip icon={<ArchiveIcon width={16} height={16} className="text-second" />}>
  This conversation is archived.
</ChatReadOnlyTip>`,
                },
                {
                    label: 'usage reminder',
                    description:
                        'The usage reminder apps/chat shows above the composer: `tone="warn"` colours the copy, the inline Redeem link uses `text-highlight hover:underline`, and the critical reminder (which does not hide by itself) gets a dismiss IconButton through `action`.',
                    render: <ChatReadOnlyTipDemo usage />,
                    usage: `import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';

<ChatReadOnlyTip tone="warn" className="mb-2">
  You've used 85% of your usage limit.{' '}
  <button type="button" className="text-highlight hover:underline" onClick={onRedeem}>
    Redeem a code
  </button>{' '}
  to claim more.
</ChatReadOnlyTip>

<ChatReadOnlyTip
  tone="warn"
  className="mb-2"
  action={<IconButton icon={CloseIcon} size="sm" label="Dismiss" onClick={onDismiss} />}
>
  Only 120 credits left. Redeem a code to keep chatting.
</ChatReadOnlyTip>`,
                },
            ],
        },
        {
            slug: 'thinking-indicator',
            title: 'Thinking Indicator',
            description:
                'Live @dimensiondev/ui/ThinkingIndicator — a breathing dot shown while the chat assistant is generating a reply.',
            examples: [
                {
                    render: (
                        <Swatch label="default">
                            <ThinkingIndicator />
                        </Swatch>
                    ),
                    usage: `import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import '@dimensiondev/ui/ThinkingIndicator.css';

<ThinkingIndicator />`,
                },
            ],
        },
        {
            slug: 'reasoning-row',
            title: 'Reasoning Row',
            description:
                'Live @dimensiondev/ui/ReasoningRow — expandable one-line reasoning disclosure. While running, the summary tracks the latest line and auto-scrolls to the tail; when idle it shows the first line.',
            examples: [
                {
                    label: 'idle',
                    render: (
                        <div className="w-full max-w-lg">
                            <ReasoningRow
                                text={'Considering the request.\nChecking the relevant files.'}
                                running={false}
                                runningLabel="Thinking…"
                                idleLabel="Thought"
                            />
                        </div>
                    ),
                    usage: `import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';

<ReasoningRow
  text={text}
  running={false}
  runningLabel="Thinking…"
  idleLabel="Thought"
/>`,
                },
                {
                    label: 'running',
                    render: (
                        <div className="w-full max-w-lg">
                            <ReasoningRow
                                text={'Considering the request.\nChecking the relevant files.'}
                                running
                                runningLabel="Thinking…"
                                idleLabel="Thought"
                            />
                        </div>
                    ),
                    usage: `import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';

<ReasoningRow
  text={text}
  running
  runningLabel="Thinking…"
  idleLabel="Thought"
/>`,
                },
            ],
        },
    ],
    groups: [modelsGroup],
};
