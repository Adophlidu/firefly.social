import type { CatalogCategory } from '#/catalog/types.js';
import { ChatToolCallsDemo } from '#/components/catalog/ChatToolCallsDemo.js';
import { ChatToolIconsDemo } from '#/components/catalog/ChatToolIconsDemo.js';
import {
    BashToolResultErrorDemo,
    BashToolResultSuccessDemo,
    BashToolResultTruncatedDemo,
    FileToolResultGapDemo,
    FileToolResultNewDemo,
    FileToolResultUpdateDemo,
    TodoToolResultDemo,
} from '#/components/catalog/ChatToolResultDemos.js';
import { QuestionOptionListDemo } from '#/components/catalog/QuestionOptionListDemo.js';
import {
    ToolCallCardAskDemo,
    ToolCallCardBashDemo,
    ToolCallCardErrorDemo,
    ToolCallCardFileDemo,
    ToolCallCardRunningDemo,
    ToolCallCardSettledDemo,
    ToolCallCardTodoCompleteDemo,
    ToolCallCardTodoDemo,
    ToolCallCardWalletDemo,
    ToolCallCardWalletDeniedDemo,
    ToolCallCardWalletSendDemo,
    ToolCallCardWalletTypedDemo,
} from '#/components/catalog/ToolCallCardDemo.js';
import {
    ToolFeedbackWindowRunningDemo,
    ToolFeedbackWindowSettledDemo,
} from '#/components/catalog/ToolFeedbackWindowDemo.js';
import {
    TurnActivityExploreRunningDemo,
    TurnActivityExploreSettledDemo,
    TurnActivityLabelsDemo,
    TurnActivityRunDemo,
    TurnActivityTodoCompleteDemo,
    TurnActivityTodoDemo,
    TurnActivityWorkedDemo,
} from '#/components/catalog/TurnActivityGroupDemo.js';

export const chatCategory: CatalogCategory = {
    slug: 'chat',
    label: 'Chat',
    description: 'Assistant turn chrome extracted from apps/chat into @dimensiondev/ui.',
    entries: [
        {
            slug: 'chat-tool-calls',
            title: 'Chat Tool Calls',
            referenceOnly: true,
            description:
                'Live @dimensiondev/ui ToolCallCard / ToolFeedbackWindow / TurnActivityRow — the same imports apps/chat AssistantMessage uses. Isolated pages for those components are listed below. The catalog only feeds Eve-shaped parts; grouping comes from buildTurnTimeline. Remote tools stay in flight for a few seconds. Auto-play never inserts a confirmation card — pick Sign / Ask when you want one. The live Tool window stays open while calls can still join; Worked is that window after it closes. A pending approval or question splits two windows and parks new calls until you reply. Pause only stops scheduling. Complete waits for in-flight rows, then starts a summary — the same close as the agent beginning non-tool content. Abort fails in-flight rows; Clear drops every part.',
            examples: [
                {
                    render: <ChatToolCallsDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import { buildTurnTimeline } from '@dimensiondev/ui/turnTimeline';
// apps/chat AssistantMessage.tsx uses these same imports.`,
                },
            ],
        },
        {
            slug: 'chat-tool-icons',
            title: 'Chat Tool Icons',
            referenceOnly: true,
            description:
                'Style reference for the live ToolCallCard glyphs in @dimensiondev/ui. Brand rows already have dedicated marks; generic rows still share a variant glyph — review those for per-tool replacements. Icons render at 24px here; chat uses 14px.',
            examples: [
                {
                    render: <ChatToolIconsDemo />,
                    usage: `// Per-tool glyphs: packages/ui/src/toolRowModel.ts TOOL_ICON_OVERRIDES
// Prefixes: farcaster_* / lens_* / twitter_* / okx_*
// Fallback variants: market, chain, trade, social, wallet, search, read, others`,
                },
            ],
        },
        {
            slug: 'tool-call-card',
            title: 'Tool Call Card',
            description:
                'Live @dimensiondev/ui/ToolCallCard — one tool row. Running rows pulse; settled rows mute the phrase after the name. Bash / file / todo expand a result body unless a parent window passes summaryOnly. A finished todo list collapses until you click the row. Ask and wallet cards stay interactive until you reply, then collapse to a one-line summary.',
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
                    label: 'bash',
                    description: 'Settled bash call with the compact terminal body.',
                    render: <ToolCallCardBashDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';

<ToolCallCard part={bashPart} interactive={false} isStreaming={false} onRespond={onRespond} />`,
                },
                {
                    label: 'file',
                    description: 'write_file update — only the changed lines, with previousFileContent.',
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
                'Live @dimensiondev/ui/ToolFeedbackWindow — the one-line live Tool window. It always renders ToolCallCard with summaryOnly, so bash / file / todo bodies stay hidden until the window closes into Worked.',
            examples: [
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
                    description: 'A finished call still sits in the open window until it closes.',
                    render: <ToolFeedbackWindowSettledDemo />,
                    usage: `import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';

<ToolFeedbackWindow
  part={part}
  interactive={false}
  isStreaming={false}
  onRespond={onRespond}
/>`,
                },
            ],
        },
        {
            slug: 'turn-activity-group',
            title: 'Turn Activity Group',
            description:
                'Live @dimensiondev/ui/TurnActivityGroup — Worked and secondary groups (explore / run / todo). A group of one tool is the card itself, not Edit 1 file / Ran command around it. Expand All only belongs on Worked when it contains nested groups.',
            examples: [
                {
                    label: 'worked',
                    description:
                        'Explore group of two calls, plus a single write unwrapped — not "Edit 1 file". Hover Worked for Expand All.',
                    render: <TurnActivityWorkedDemo />,
                    usage: `import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityRow kind="worked" running={false} count={3} fileCount={1} thinkEffort={null} durationMs={12400} startMs={undefined} defaultExpanded expandAll>
  <TurnActivityGroupRow group={exploreGroup}>{children}</TurnActivityGroupRow>
  <ToolCallCard part={writeFilePart} interactive={false} isStreaming={false} previousFileContent={previous} onRespond={onRespond} />
</TurnActivityRow>`,
                },
                {
                    label: 'explore running',
                    render: <TurnActivityExploreRunningDemo />,
                    usage: `import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={runningExploreGroup} defaultExpanded>
  <ToolCallCard part={searchPart} interactive isStreaming onRespond={onRespond} />
  <ToolCallCard part={quotePart} interactive isStreaming onRespond={onRespond} />
</TurnActivityGroupRow>`,
                },
                {
                    label: 'explore settled',
                    description: 'Settled groups drop the separator dot and mute the duration.',
                    render: <TurnActivityExploreSettledDemo />,
                    usage: `import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={settledExploreGroup} defaultExpanded>
  {toolCards}
</TurnActivityGroupRow>`,
                },
                {
                    label: 'run',
                    render: <TurnActivityRunDemo />,
                    usage: `import { TurnActivityGroupRow } from '@dimensiondev/ui/TurnActivityGroup';

<TurnActivityGroupRow group={runGroup} defaultExpanded>
  <ToolCallCard part={gitStatusPart} interactive={false} isStreaming={false} onRespond={onRespond} />
  <ToolCallCard part={pnpmTestPart} interactive={false} isStreaming={false} onRespond={onRespond} />
</TurnActivityGroupRow>`,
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
            slug: 'bash-tool-result',
            title: 'Bash Tool Result',
            description:
                'Live @dimensiondev/ui/BashToolResult — compact terminal for a bash tool call. ToolCallCard builds this view from the Eve bash input/output; the catalog feeds the view directly.',
            examples: [
                {
                    label: 'success',
                    render: <BashToolResultSuccessDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult
  view={{
    command: 'git status --short',
    title: 'Git',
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
                    render: <BashToolResultErrorDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult
  view={{
    command: 'ls /missing',
    title: 'ls',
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
                    render: <BashToolResultTruncatedDemo />,
                    usage: `import { BashToolResult } from '@dimensiondev/ui/BashToolResult';

<BashToolResult view={{ ...view, truncated: true }} />`,
                },
            ],
        },
        {
            slug: 'file-tool-result',
            title: 'File Tool Result',
            description:
                'Live @dimensiondev/ui/FileToolResult — compact diff card for write_file. Wrap / unwrap lives in the header. ToolCallCard builds this view with parseFileWrite.',
            examples: [
                {
                    label: 'new file',
                    render: <FileToolResultNewDemo />,
                    usage: `import { FileToolResult } from '@dimensiondev/ui/FileToolResult';
import { parseFileWrite } from '@dimensiondev/ui/parseFileWrite';

const view = parseFileWrite({ filePath, content }, { existed: false, path: filePath });
if (view) return <FileToolResult view={view} />;`,
                },
                {
                    label: 'update',
                    description: 'Only the changed lines, colored as a diff.',
                    render: <FileToolResultUpdateDemo />,
                    usage: `import { FileToolResult } from '@dimensiondev/ui/FileToolResult';
import { parseFileWrite } from '@dimensiondev/ui/parseFileWrite';

const view = parseFileWrite(input, output, previousFileContent);
if (view) return <FileToolResult view={view} />;`,
                },
                {
                    label: 'gap',
                    description: 'Disconnected hunks insert a ··· marker.',
                    render: <FileToolResultGapDemo />,
                    usage: `import { FileToolResult } from '@dimensiondev/ui/FileToolResult';

<FileToolResult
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
    ],
};
