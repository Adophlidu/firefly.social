import type { ChatToolPart } from '#/chatToolTypes.js';
import { resolveApprovalAction } from '#/walletApproval.js';

/**
 * `sandbox_allow_domain` approval (firefly_agent doc/api.md "Sandbox network
 * approvals"): the host the sandbox would open and the agent's reason. The
 * host is the only thing the person can judge the call by.
 */

export const SANDBOX_ALLOW_DOMAIN_TOOL = 'sandbox_allow_domain';

export interface SandboxDomainApproval {
    host: string;
    reason: string | null;
}

/** `input.url` is a URL or a bare host, as the model passed it. */
export function sandboxHostFromUrl(value: string): string {
    const trimmed = value.trim();
    try {
        return new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).hostname || trimmed;
    } catch {
        return trimmed;
    }
}

export function describeSandboxDomainApproval(part: ChatToolPart): SandboxDomainApproval | null {
    const action = resolveApprovalAction(part);
    if (action.toolName !== SANDBOX_ALLOW_DOMAIN_TOOL) return null;

    const input = action.input && typeof action.input === 'object' ? (action.input as Record<string, unknown>) : {};
    const url = typeof input.url === 'string' ? input.url : '';
    const host = sandboxHostFromUrl(url);
    if (!host) return null;

    const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
    return { host, reason: reason || null };
}

/** The backend-written approval prompt, unless it is eve's default "Approve tool call: X". */
export function customApprovalPrompt(part: ChatToolPart): string | null {
    const inputRequest = part.toolMetadata?.eve?.inputRequest;
    if (inputRequest?.kind !== 'tool-approval') return null;
    const prompt = inputRequest.prompt?.trim();
    return prompt && !/^Approve\b/.test(prompt) ? prompt : null;
}
