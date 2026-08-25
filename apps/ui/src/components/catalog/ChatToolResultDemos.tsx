'use client';

import { BashToolResult } from '@dimensiondev/ui/BashToolResult';
import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';
import { TodoToolResult } from '@dimensiondev/ui/TodoToolResult';
import { memo } from 'react';

export const BashToolResultRunningDemo = memo(function BashToolResultRunningDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                running
                view={{
                    command: 'git status --short',
                    title: 'git status --short',
                    language: 'bash',
                    reason: 'See dirty files',
                    stdout: '',
                    stderr: '',
                    exitCode: null,
                    truncated: false,
                }}
            />
        </div>
    );
});

export const BashToolResultSuccessDemo = memo(function BashToolResultSuccessDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                view={{
                    command: 'git status --short',
                    title: 'git status --short',
                    language: 'bash',
                    reason: 'See dirty files',
                    stdout: ' M apps/chat/src/components/AssistantMessage.tsx\n?? apps/ui/src/components/catalog/ChatToolCallsDemo.tsx',
                    stderr: '',
                    exitCode: 0,
                    truncated: false,
                }}
            />
        </div>
    );
});

export const BashToolResultErrorDemo = memo(function BashToolResultErrorDemo() {
    return (
        <div className="w-full">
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
            />
        </div>
    );
});

export const BashToolResultMultilineDemo = memo(function BashToolResultMultilineDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                view={{
                    command: "python3 - <<'PY'\nprint(1)\nPY",
                    title: "python3 - <<'PY'\nprint(1)\nPY",
                    language: 'python',
                    reason: 'Convert hex strings to decimals',
                    stdout: '1',
                    stderr: '',
                    exitCode: 0,
                    truncated: false,
                }}
            />
        </div>
    );
});

export const BashToolResultTruncatedDemo = memo(function BashToolResultTruncatedDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                view={{
                    command: 'pnpm test --filter=@dimensiondev/firefly-chat',
                    title: 'pnpm test --filter=@dimensiondev/firefly-chat',
                    language: 'bash',
                    reason: 'Run chat unit tests',
                    stdout: '✓ tests/toolRowModel.test.ts (18)\n✓ tests/turnTimeline.test.ts (16)',
                    stderr: 'warning: extra peer dependency',
                    exitCode: 0,
                    truncated: true,
                }}
            />
        </div>
    );
});

export const BashToolResultStackedDemo = memo(function BashToolResultStackedDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                view={{
                    command: 'git status --short',
                    title: 'git status --short',
                    language: 'bash',
                    reason: 'See dirty files',
                    stdout: ' M apps/chat/src/components/AssistantMessage.tsx\n?? apps/ui/src/components/catalog/ChatToolCallsDemo.tsx',
                    stderr: '',
                    exitCode: 0,
                    truncated: false,
                }}
            />
            <BashToolResult
                view={{
                    command: 'pnpm test --filter=@dimensiondev/firefly-chat',
                    title: 'pnpm test --filter=@dimensiondev/firefly-chat',
                    language: 'bash',
                    reason: 'Run chat unit tests',
                    stdout: '✓ tests/toolRowModel.test.ts (18)\n✓ tests/turnTimeline.test.ts (16)',
                    stderr: 'warning: extra peer dependency',
                    exitCode: 0,
                    truncated: true,
                }}
            />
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
            />
        </div>
    );
});

export const CodeToolResultRunningDemo = memo(function CodeToolResultRunningDemo() {
    return (
        <div className="w-full">
            <CodeToolResult
                running
                view={{
                    title: 'QuoteCard.tsx',
                    path: '/workspace/apps/chat/src/components/QuoteCard.tsx',
                    language: 'typescript',
                    reason: 'New quote row',
                    lines: [
                        { kind: 'add', text: 'export function QuoteCard({ symbol }: { symbol: string }) {' },
                        { kind: 'add', text: '    return <p className="text-sm text-second">{symbol}</p>;' },
                        { kind: 'add', text: '}' },
                    ],
                }}
            />
        </div>
    );
});

export const CodeToolResultOneLineDemo = memo(function CodeToolResultOneLineDemo() {
    return (
        <div className="w-full">
            <CodeToolResult
                view={{
                    title: 'VERSION',
                    path: '/workspace/VERSION',
                    language: 'plaintext',
                    reason: 'Bump version',
                    lines: [{ kind: 'add', text: '1.4.0' }],
                }}
            />
        </div>
    );
});

export const CodeToolResultNewDemo = memo(function CodeToolResultNewDemo() {
    return (
        <div className="w-full">
            <CodeToolResult
                view={{
                    title: 'QuoteCard.tsx',
                    path: '/workspace/apps/chat/src/components/QuoteCard.tsx',
                    language: 'typescript',
                    reason: 'New quote row',
                    lines: [
                        { kind: 'add', text: 'export function QuoteCard({ symbol }: { symbol: string }) {' },
                        { kind: 'add', text: '    return <p className="text-sm text-second">{symbol}</p>;' },
                        { kind: 'add', text: '}' },
                    ],
                }}
            />
        </div>
    );
});

export const CodeToolResultUpdateDemo = memo(function CodeToolResultUpdateDemo() {
    return (
        <div className="w-full">
            <CodeToolResult
                view={{
                    title: 'toolRowModel.ts',
                    path: '/workspace/packages/ui/src/toolRowModel.ts',
                    language: 'typescript',
                    reason: 'Title for get_tweet',
                    lines: [
                        { kind: 'delete', text: '    get_tweet: () => t`Get Status`,' },
                        { kind: 'add', text: '    get_tweet: () => t`Get Tweet`,' },
                    ],
                }}
            />
        </div>
    );
});

export const CodeToolResultGapDemo = memo(function CodeToolResultGapDemo() {
    return (
        <div className="w-full">
            <CodeToolResult
                view={{
                    title: 'toolRowModel.ts',
                    path: '/workspace/packages/ui/src/toolRowModel.ts',
                    language: 'typescript',
                    reason: 'Rename two titles',
                    lines: [
                        { kind: 'delete', text: '    get_cast: () => t`Get Status`,' },
                        { kind: 'add', text: '    get_cast: () => t`Get Cast`,' },
                        { kind: 'gap', text: '···' },
                        { kind: 'delete', text: '    get_tweet: () => t`Get Status`,' },
                        { kind: 'add', text: '    get_tweet: () => t`Get Tweet`,' },
                    ],
                }}
            />
        </div>
    );
});

export const TodoToolResultDemo = memo(function TodoToolResultDemo() {
    return (
        <div className="w-full">
            <TodoToolResult
                items={[
                    { content: 'Look up ETH quote', status: 'completed' },
                    { content: 'Check wallet allowance', status: 'completed' },
                    { content: 'Draft the swap plan', status: 'in_progress' },
                    { content: 'Ask which venue to use', status: 'pending' },
                    { content: 'Skip the old venue', status: 'cancelled' },
                ]}
            />
        </div>
    );
});
