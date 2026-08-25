'use client';

import { BashToolResult } from '@dimensiondev/ui/BashToolResult';
import { CodeToolResult } from '@dimensiondev/ui/CodeToolResult';
import {
    LANGUAGE_ICON_LANGUAGES,
    LanguageIcon,
    type LanguageIconLanguage,
} from '@dimensiondev/ui/LanguageIcon';
import { TodoToolResult } from '@dimensiondev/ui/TodoToolResult';
import { memo } from 'react';

import { Swatch } from '#/components/catalog/Swatch.js';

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

const LANGUAGE_SAMPLES: Record<LanguageIconLanguage, { file: string; line: string }> = {
    typescript: { file: 'QuoteCard.tsx', line: 'export const n = 1;' },
    javascript: { file: 'index.js', line: 'export const n = 1;' },
    python: { file: 'main.py', line: 'def greet(name): return name' },
    rust: { file: 'main.rs', line: 'fn main() {}' },
    go: { file: 'main.go', line: 'package main' },
    css: { file: 'styles.css', line: '.root { display: flex; }' },
    scss: { file: 'styles.scss', line: '$gap: 8px;' },
    html: { file: 'index.html', line: '<main>Hello</main>' },
    xml: { file: 'config.xml', line: '<root />' },
    json: { file: 'package.json', line: '{ "name": "firefly" }' },
    markdown: { file: 'README.md', line: '# Firefly' },
    bash: { file: 'setup.sh', line: 'echo hello' },
    sql: { file: 'schema.sql', line: 'SELECT 1;' },
    yaml: { file: 'config.yaml', line: 'name: firefly' },
    plaintext: { file: 'VERSION', line: '1.4.0' },
};

export const CodeToolResultLanguageIconsDemo = memo(function CodeToolResultLanguageIconsDemo() {
    return (
        <div className="flex w-full flex-col gap-8">
            <div className="flex flex-wrap items-start gap-4">
                {LANGUAGE_ICON_LANGUAGES.map((language) => (
                    <Swatch key={language} label={language}>
                        <LanguageIcon language={language} size={24} />
                    </Swatch>
                ))}
            </div>
            <div className="w-full">
                {LANGUAGE_ICON_LANGUAGES.map((language) => {
                    const sample = LANGUAGE_SAMPLES[language];
                    return (
                        <CodeToolResult
                            key={language}
                            view={{
                                title: sample.file,
                                path: `/workspace/${sample.file}`,
                                language,
                                reason: language,
                                lines: [{ kind: 'add', text: sample.line }],
                            }}
                        />
                    );
                })}
            </div>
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
