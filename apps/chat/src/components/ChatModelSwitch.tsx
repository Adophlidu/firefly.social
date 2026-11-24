'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChatModelMenu } from '@dimensiondev/ui/ChatModelMenu';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useRef, useState } from 'react';

import { CHAT_MODEL_IDS, type ChatModelId, getChatModelSwitchOptions, isChatModelId } from '#/lib/models.js';

interface ChatModelSwitchProps {
    selectedModelId: ChatModelId;
    onSelectModel: (modelId: ChatModelId) => void;
    /** Opens upward when the composer sits at the bottom of a conversation. */
    placement: 'top' | 'bottom';
    className?: string;
}

/** Text button under the composer that switches between Auto (Flash) and Uncensored. */
export const ChatModelSwitch = memo(function ChatModelSwitch({
    selectedModelId,
    onSelectModel,
    placement,
    className,
}: ChatModelSwitchProps) {
    const { t } = useLingui();
    const [isOpen, setIsOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    useOnClickOutside([buttonRef, menuRef], () => setIsOpen(false));

    const options = getChatModelSwitchOptions();
    // Smart and Balanced run on Flash server-side, so the switch shows them as Auto.
    const selectedId = selectedModelId === CHAT_MODEL_IDS.uncensored ? CHAT_MODEL_IDS.uncensored : CHAT_MODEL_IDS.flash;
    const selected = options.find((option) => option.id === selectedId) ?? options[0];

    return (
        <div
            className={cn('relative', className)}
            onKeyDown={(event) => {
                if (event.key === 'Escape' && isOpen) {
                    event.stopPropagation();
                    setIsOpen(false);
                    buttonRef.current?.focus();
                }
            }}
        >
            <button
                ref={buttonRef}
                type="button"
                aria-label={t`Select model`}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                className={cn('flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-main hover:bg-line', {
                    'bg-line': isOpen,
                })}
                onClick={() => setIsOpen((current) => !current)}
            >
                {selected.label}
                <ChevronDownIcon
                    width={12}
                    height={12}
                    strokeWidth={2.5}
                    className={cn('text-second transition-transform', { 'rotate-180': isOpen })}
                />
            </button>
            {isOpen ? (
                <ChatModelMenu
                    ref={menuRef}
                    className="w-72"
                    placement={placement}
                    title={<Trans>Model</Trans>}
                    options={options}
                    selectedId={selectedId}
                    onSelect={(id) => {
                        setIsOpen(false);
                        if (isChatModelId(id)) onSelectModel(id);
                    }}
                />
            ) : null}
        </div>
    );
});
