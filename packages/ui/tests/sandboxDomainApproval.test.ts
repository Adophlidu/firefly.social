import type { ChatToolPart } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import { customApprovalPrompt, describeSandboxDomainApproval, sandboxHostFromUrl } from '#/sandboxDomainApproval.js';

function approvalPart(toolName: string, input: unknown, prompt: string, withAction = true): ChatToolPart {
    return {
        type: 'dynamic-tool',
        toolCallId: 'call-1',
        toolName,
        input,
        state: 'approval-requested',
        toolMetadata: {
            eve: {
                kind: 'tool-call',
                name: toolName,
                inputRequest: {
                    kind: 'tool-approval',
                    display: 'confirmation',
                    prompt,
                    requestId: 'req-1',
                    options: [
                        { id: 'approve', label: 'Approve' },
                        { id: 'cancel', label: 'Cancel' },
                    ],
                    ...(withAction ? { action: { toolName, input } } : {}),
                },
            },
        },
    } as ChatToolPart;
}

describe('sandboxHostFromUrl', () => {
    it('reduces a URL to its hostname', () => {
        expect(sandboxHostFromUrl('https://my-random-site-2026.xyz/data.json')).toBe('my-random-site-2026.xyz');
        expect(sandboxHostFromUrl('http://API.Example.com:8080/x')).toBe('api.example.com');
    });

    it('keeps a bare host', () => {
        expect(sandboxHostFromUrl(' api.github.com ')).toBe('api.github.com');
        expect(sandboxHostFromUrl('api.github.com/repos')).toBe('api.github.com');
    });
});

describe('describeSandboxDomainApproval', () => {
    const input = {
        url: 'https://my-random-site-2026.xyz',
        reason: '用户要求在沙箱中请求此站点的 /data.json 并打印内容。',
    };
    const prompt = `Let the sandbox reach my-random-site-2026.xyz? ${input.reason}`;

    it('reads the host and reason from the approval', () => {
        expect(describeSandboxDomainApproval(approvalPart('sandbox_allow_domain', input, prompt))).toEqual({
            host: 'my-random-site-2026.xyz',
            reason: input.reason,
        });
    });

    it('falls back to the tool part when the projection dropped the action', () => {
        expect(describeSandboxDomainApproval(approvalPart('sandbox_allow_domain', input, prompt, false))).toEqual({
            host: 'my-random-site-2026.xyz',
            reason: input.reason,
        });
    });

    it('ignores other tools and a missing url', () => {
        expect(describeSandboxDomainApproval(approvalPart('okx_request', input, prompt))).toBeNull();
        expect(describeSandboxDomainApproval(approvalPart('sandbox_allow_domain', {}, prompt))).toBeNull();
    });
});

describe('customApprovalPrompt', () => {
    it("returns a backend-written prompt but not eve's default", () => {
        expect(customApprovalPrompt(approvalPart('some_tool', {}, 'Let the sandbox reach x.io?'))).toBe(
            'Let the sandbox reach x.io?',
        );
        expect(customApprovalPrompt(approvalPart('some_tool', {}, 'Approve tool call: some_tool'))).toBeNull();
    });
});
