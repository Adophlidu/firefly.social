import { describe, expect, it } from 'vitest';

import { bashCommandLanguage, bashCommandTitle, parseBashResult } from '#/lib/parseBashResult.js';

describe('bashCommandTitle', () => {
    it('uses a human program name, skipping env assignments and wrappers', () => {
        expect(bashCommandTitle('ls -la')).toBe('ls');
        expect(bashCommandTitle('FOO=1 git status')).toBe('Git');
        expect(bashCommandTitle('sudo pnpm test')).toBe('pnpm');
        expect(bashCommandTitle('/usr/bin/python3 script.py')).toBe('Python');
    });

    it('reads only the first line of a heredoc', () => {
        expect(bashCommandTitle("python3 - <<'PY'\nprint(1)\nPY")).toBe('Python');
    });
});

describe('bashCommandLanguage', () => {
    it('picks a highlighter from the program title', () => {
        expect(bashCommandLanguage('Python')).toBe('python');
        expect(bashCommandLanguage('Node')).toBe('javascript');
        expect(bashCommandLanguage('Git')).toBe('bash');
        expect(bashCommandLanguage('ls')).toBe('bash');
    });
});

describe('parseBashResult', () => {
    it('returns null when the command has not arrived yet', () => {
        expect(parseBashResult(undefined, undefined)).toBeNull();
        expect(parseBashResult({}, { stdout: 'ok' })).toBeNull();
    });

    it('keeps the command while the call is still running', () => {
        expect(parseBashResult({ command: 'ls -la' }, undefined)).toEqual({
            command: 'ls -la',
            title: 'ls',
            language: 'bash',
            reason: null,
            stdout: '',
            stderr: '',
            exitCode: null,
            truncated: false,
        });
    });

    it('titles a python heredoc as Python', () => {
        expect(parseBashResult({ command: "python3 - <<'PY'\nprint(1)\nPY" }, undefined)).toMatchObject({
            title: 'Python',
            language: 'python',
            reason: null,
        });
    });

    it('keeps a model-supplied description as the reason, not the title', () => {
        expect(
            parseBashResult({ command: "python3 - <<'PY'", description: 'Convert hex strings to decimals' }, undefined),
        ).toMatchObject({
            title: 'Python',
            reason: 'Convert hex strings to decimals',
        });
    });

    it('reads eve BASH_OUTPUT_SCHEMA fields', () => {
        expect(
            parseBashResult({ command: 'pwd' }, { exitCode: 0, stderr: '', stdout: '/workspace\n', truncated: false }),
        ).toEqual({
            command: 'pwd',
            title: 'pwd',
            language: 'bash',
            reason: null,
            stdout: '/workspace\n',
            stderr: '',
            exitCode: 0,
            truncated: false,
        });
    });

    it('treats a bare string output as stdout', () => {
        expect(parseBashResult({ command: 'echo hi' }, 'hi\n')).toEqual({
            command: 'echo hi',
            title: 'echo',
            language: 'bash',
            reason: null,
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
            title: 'true',
            language: 'bash',
            reason: null,
            stdout: '',
            stderr: 'boom',
            exitCode: 1,
            truncated: true,
        });
    });
});
