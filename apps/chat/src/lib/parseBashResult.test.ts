import { describe, expect, it } from 'vitest';

import { parseBashResult } from '#/lib/parseBashResult.js';

describe('parseBashResult', () => {
    it('returns null when the command has not arrived yet', () => {
        expect(parseBashResult(undefined, undefined)).toBeNull();
        expect(parseBashResult({}, { stdout: 'ok' })).toBeNull();
    });

    it('keeps the command while the call is still running', () => {
        expect(parseBashResult({ command: 'ls -la' }, undefined)).toEqual({
            command: 'ls -la',
            stdout: '',
            stderr: '',
            exitCode: null,
            truncated: false,
        });
    });

    it('reads eve BASH_OUTPUT_SCHEMA fields', () => {
        expect(
            parseBashResult({ command: 'pwd' }, { exitCode: 0, stderr: '', stdout: '/workspace\n', truncated: false }),
        ).toEqual({
            command: 'pwd',
            stdout: '/workspace\n',
            stderr: '',
            exitCode: 0,
            truncated: false,
        });
    });

    it('treats a bare string output as stdout', () => {
        expect(parseBashResult({ command: 'echo hi' }, 'hi\n')).toEqual({
            command: 'echo hi',
            stdout: 'hi\n',
            stderr: '',
            exitCode: null,
            truncated: false,
        });
    });

    it('parses a JSON-string payload', () => {
        expect(
            parseBashResult({ command: 'true' }, '{"exitCode":1,"stderr":"boom","stdout":"","truncated":true}'),
        ).toEqual({
            command: 'true',
            stdout: '',
            stderr: 'boom',
            exitCode: 1,
            truncated: true,
        });
    });
});
