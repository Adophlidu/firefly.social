import { describe, expect, it } from 'vitest';

import { authorizationKind } from '#/authorizationKind.js';

describe('authorizationKind', () => {
    it('treats eve resume callbacks as credential bind cards', () => {
        expect(authorizationKind('https://agent.example/eve/v1/connections/okx_cex/callback/tok123')).toBe(
            'credential',
        );
    });

    it('treats any other http(s) url as a page to open', () => {
        expect(authorizationKind('https://mcp.notion.com/authorize?response_type=code&state=x')).toBe('link');
        expect(authorizationKind('https://agent.example/eve/v1/connections/notion')).toBe('link');
    });

    it('shows no button for a missing, malformed or non-http url', () => {
        expect(authorizationKind(undefined)).toBe('none');
        expect(authorizationKind('not a url')).toBe('none');
        expect(authorizationKind('javascript:alert(1)')).toBe('none');
    });
});
