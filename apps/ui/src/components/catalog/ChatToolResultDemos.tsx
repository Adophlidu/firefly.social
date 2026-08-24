'use client';

import { BashToolResult } from '@dimensiondev/ui/BashToolResult';
import { FileToolResult } from '@dimensiondev/ui/FileToolResult';
import { TodoToolResult } from '@dimensiondev/ui/TodoToolResult';
import { memo } from 'react';

export const BashToolResultSuccessDemo = memo(function BashToolResultSuccessDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                view={{
                    command: 'git status --short',
                    title: 'Git',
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
                    title: 'ls',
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

export const BashToolResultTruncatedDemo = memo(function BashToolResultTruncatedDemo() {
    return (
        <div className="w-full">
            <BashToolResult
                view={{
                    command: 'pnpm test --filter=@dimensiondev/firefly-chat',
                    title: 'pnpm',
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

export const FileToolResultNewDemo = memo(function FileToolResultNewDemo() {
    return (
        <div className="w-full">
            <FileToolResult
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

export const FileToolResultUpdateDemo = memo(function FileToolResultUpdateDemo() {
    return (
        <div className="w-full">
            <FileToolResult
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

export const FileToolResultGapDemo = memo(function FileToolResultGapDemo() {
    return (
        <div className="w-full">
            <FileToolResult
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
