'use client';

import { useMount } from '@dimensiondev/hooks/useMount';
import { AddSquareIcon } from '@dimensiondev/icons/AddSquareIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { PollIcon } from '@dimensiondev/icons/PollIcon';
import { SubtractSquareIcon } from '@dimensiondev/icons/SubtractSquareIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { formInputClassName } from '@dimensiondev/ui/FormInput';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useRef } from 'react';

import { DurationSelector } from '#/components/Poll/DurationSelector.js';
import { POLL_OPTIONS_MIN_COUNT, POLL_PEER_OPTION_MAX_CHARS } from '#/constants/poll.js';
import { createPollOption, getPollOptionsMaxLength } from '#/helpers/polls.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeModalContext } from '#/modals/ComposeModal/context.js';
import type { PollOption } from '#/providers/types/Poll.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { CompositePost } from '#/types/compose.js';

interface PollCreatorCardProps {
    post: CompositePost;
    readonly?: boolean;
}

export const PollCreatorCard = memo<PollCreatorCardProps>(function PollCreatorCard({ post, readonly }) {
    const pollCardRef = useRef<HTMLDivElement>(null);
    const { updatePoll } = useComposeStateStore();
    const { availableSources } = useCompositePost();
    const { variant } = useComposeModalContext();

    useMount(() => {
        // scroll into view when first mount
        pollCardRef.current?.scrollIntoView({ block: 'center' });
    });

    const { poll } = post;
    if (!poll) return null;

    const removeOption = (option: PollOption) => {
        const newOptions = poll.options.filter((o) => o.id !== option.id);
        updatePoll({ ...poll, options: newOptions });
    };
    const addOption = () => {
        updatePoll({ ...poll, options: [...poll.options, createPollOption()] });
    };
    const onOptionChange = (option: PollOption, label: string) => {
        const newOptions = poll.options.map((o) => (o.id === option.id ? { ...o, label } : o));
        updatePoll({ ...poll, options: newOptions });
    };

    return (
        <div
            ref={pollCardRef}
            className={cn(
                'rounded-2xl border border-secondaryLine bg-lightBottom p-3 dark:bg-darkBottom',
                variant === 'inline' ? 'mt-3' : 'mt-14',
            )}
        >
            <div className="flex items-center justify-between text-lightMain">
                <div className="flex items-center gap-2">
                    <PollIcon width={24} height={24} />
                    <span className="text-lg font-bold">
                        <Trans>Poll</Trans>
                    </span>
                </div>
                {!readonly ? (
                    <Tooltip content={<Trans>Remove Poll</Trans>} placement="top">
                        <CloseIcon width={20} height={20} className="cursor-pointer" onClick={() => updatePoll(null)} />
                    </Tooltip>
                ) : null}
            </div>
            <div>
                {poll.options.map((option, index) => (
                    <div
                        className={formInputClassName({
                            className: 'mt-4 flex items-center gap-2 focus-within:ring-2 focus-within:ring-highlight',
                        })}
                        key={option.id}
                    >
                        <div className="h-full min-w-0 flex-1">
                            <input
                                className="size-full border-none bg-transparent p-0 text-base text-main outline-none placeholder:text-secondary focus:ring-0"
                                value={option.label}
                                placeholder={t`Choice ${index + 1}`}
                                aria-label={t`Choice ${index + 1}`}
                                onChange={(e) => onOptionChange(option, e.target.value)}
                                readOnly={readonly}
                                maxLength={POLL_PEER_OPTION_MAX_CHARS}
                                autoFocus={poll.options.length === POLL_OPTIONS_MIN_COUNT ? index === 0 : true}
                            />
                        </div>
                        {index >= POLL_OPTIONS_MIN_COUNT && (
                            <IconButton
                                icon={SubtractSquareIcon}
                                label={t`Remove Choice`}
                                size="sm"
                                className="-mr-1.5"
                                disabled={readonly}
                                onClick={() => removeOption(option)}
                            />
                        )}
                    </div>
                ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
                <ClickableButton
                    disabled={readonly || poll.options.length >= getPollOptionsMaxLength(availableSources)}
                    className="flex cursor-pointer items-center gap-2 text-lightMain"
                    onClick={addOption}
                >
                    <AddSquareIcon width={20} height={20} />
                    <span className="text-medium">
                        <Trans>Add another option</Trans>
                    </span>
                </ClickableButton>
            </div>
            <DurationSelector poll={poll} readonly={readonly} />
        </div>
    );
});
