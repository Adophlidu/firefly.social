import { describe, expect, it } from 'vitest';

import { splitTextChildren } from '#/markup/splitTextChildren.js';

describe('splitTextChildren', () => {
    it('returns the text untouched when nothing matches', () => {
        expect(splitTextChildren(/#\w+/g, 'plain text')).toEqual([{ type: 'text', value: 'plain text' }]);
    });

    it('splits a single match into surrounding text and a link node', () => {
        const nodes = splitTextChildren(/#(\w+)/g, 'go #firefly now');
        expect(nodes).toEqual([
            { type: 'text', value: 'go ' },
            {
                type: 'link',
                title: '#firefly',
                url: '#firefly',
                children: [{ type: 'text', value: '#firefly' }],
            },
            { type: 'text', value: ' now' },
        ]);
    });

    it('handles adjacent matches and a trailing match', () => {
        const nodes = splitTextChildren(/#(\w+)/g, '#a #b');
        expect(nodes.map((node) => node.type)).toEqual(['link', 'text', 'link']);
        expect(nodes.at(-1)).toEqual({
            type: 'link',
            title: '#b',
            url: '#b',
            children: [{ type: 'text', value: '#b' }],
        });
    });
});
