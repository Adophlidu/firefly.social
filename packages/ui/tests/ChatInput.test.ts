import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ChatInput, type ChatInputProps } from '#/ChatInput.js';

vi.mock('@lingui/react/macro', () => ({
    useLingui: () => ({ t: (strings: TemplateStringsArray) => strings.join('') }),
}));

function noop() {
    return;
}

function render(props: Partial<ChatInputProps>) {
    return renderToStaticMarkup(
        createElement(ChatInput, {
            value: '',
            onChange: noop,
            onSend: noop,
            attachments: [{ id: 'a', previewUrl: 'blob:a', filename: 'a.png' }],
            onRemoveAttachment: noop,
            contextCard: createElement('a', { href: '/card' }),
            onRemoveContextCard: noop,
            quote: 'excerpt',
            onRemoveQuote: noop,
            onAddFiles: noop,
            modelSelector: { options: [], selectedId: 'smart', selectedLabel: 'Smart', onSelect: noop },
            ...props,
        }),
    );
}

describe('ChatInput', () => {
    it('keeps attached items removable while the composer is locked', () => {
        const html = render({ disabled: true });
        const actionRow = html.lastIndexOf('<div inert=""');
        const items = html.slice(0, actionRow);
        const actions = html.slice(actionRow);

        // Only the card's content is inert, not its remove button.
        expect(html).toContain('<div inert="" class="[&amp;&gt;*]:!my-0"><a href="/card"></a></div>');
        expect(items).toContain('aria-label="Remove attached card"');
        expect(items).toContain('aria-label="Remove quote"');
        expect(items).toContain('aria-label="Remove attachment"');
        // aria-disabled on an ancestor would also mark the remove buttons disabled.
        expect(html).not.toContain('aria-disabled');

        expect(actions).toContain('<textarea');
        expect(actions).toContain('aria-label="Attach"');
        expect(actions).toContain('aria-label="Select model"');
        expect(actions).toContain('aria-label="Send"');
    });

    it('hides the command menu while the composer is locked', () => {
        const commands = [{ name: 'usage', description: 'Show usage' }];

        expect(render({ value: '/us', commands })).toContain('/usage');
        expect(render({ value: '/us', commands, disabled: true })).not.toContain('/usage');
    });

    it('leaves an unlocked composer interactive', () => {
        expect(render({})).not.toContain('inert');
    });
});
