import { describe, expect, it } from 'vitest';

import { buildReportOnlyCsp } from '#/lib/reportOnlyCsp.js';

function directive(csp: string, name: string): string[] {
    const found = csp
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${name} `));
    return found ? found.split(' ').slice(1) : [];
}

describe('buildReportOnlyCsp', () => {
    it('allows the agent backend origin for fetches', () => {
        const csp = buildReportOnlyCsp('https://agent.example.dev/some/path');
        expect(directive(csp, 'connect-src')).toContain('https://agent.example.dev');
    });

    it('does not allow arbitrary hosts for images or fetches', () => {
        const csp = buildReportOnlyCsp('https://dev-agent.firefly.land');
        expect(directive(csp, 'img-src')).not.toContain('*');
        expect(directive(csp, 'connect-src')).not.toContain('*');
        expect(directive(csp, 'img-src')).toContain('https://*.firefly.land');
    });

    it('reports to the apps/web beacon route', () => {
        const csp = buildReportOnlyCsp('https://dev-agent.firefly.land');
        expect(directive(csp, 'report-uri')).toEqual(['/api/beacon/csp']);
        expect(directive(csp, 'report-to')).toEqual(['csp-endpoint']);
    });

    it('skips an unparseable agent host instead of emitting it', () => {
        expect(buildReportOnlyCsp('not a url')).not.toContain('not a url');
    });
});
