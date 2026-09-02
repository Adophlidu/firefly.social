'use client';

import { CodeBlock } from '@dimensiondev/ui/CodeBlock';
import { memo } from 'react';

const SAMPLE = `function greet(name: string) {
  return \`hello, \${name}\`;
}`;

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- CodeBlock wraps its copy trigger in a Tooltip, so it has
// to originate in a client component rather than directly in the (server) catalog page.
export const CodeBlockDemo = memo(function CodeBlockDemo() {
    return (
        <CodeBlock code={SAMPLE} lang="ts" copyLabel="Copy" copiedLabel="Copied">
            <code>{SAMPLE}</code>
        </CodeBlock>
    );
});
