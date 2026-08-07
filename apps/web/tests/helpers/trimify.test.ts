import { describe, expect, test } from 'vitest';

import { trimify, trimifyPost } from '#/helpers/trimify.js';

describe('trimify', () => {
    test('trims surrounding whitespace and marks newlines with a trailing &nbsp;', () => {
        expect(trimify('  hello\nworld  ')).toBe('hello&nbsp; \nworld');
    });
});

describe('trimifyPost', () => {
    test('normalizes CRLF/CR to LF', () => {
        expect(trimifyPost('line1\r\nline2\r\n')).toBe('line1\nline2');
    });

    test('collapses 3+ consecutive blank lines down to one blank line', () => {
        expect(trimifyPost('para1\n\n\n\npara2')).toBe('para1\n\npara2');
    });

    test('inserts a blank line before a list that directly follows a paragraph', () => {
        expect(trimifyPost('Some text\n- item one\n- item two')).toBe('Some text\n\n- item one\n- item two');
    });

    test('does not double the blank line when the list is already separated', () => {
        expect(trimifyPost('Some text\n\n- item one\n- item two')).toBe('Some text\n\n- item one\n- item two');
    });

    test('recognizes numbered lists too', () => {
        expect(trimifyPost('Intro\n1. first\n2. second')).toBe('Intro\n\n1. first\n2. second');
    });

    test('leaves list-marker-like lines untouched inside a fenced code block', () => {
        expect(trimifyPost('```\n- not a list\n* also not\n```')).toBe('```\n- not a list\n* also not\n```');
    });

    test('does not insert a blank line between a blockquote and a following list', () => {
        expect(trimifyPost('> quoted\n- item')).toBe('> quoted\n- item');
    });
});
