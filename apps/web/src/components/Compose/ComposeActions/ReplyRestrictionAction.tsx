'use client';

import { ENABLED_REPLY_SETTINGS_POST_SOURCES } from '@dimensiondev/constants/computed';
import { RestrictionType } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';
import { cn } from '@dimensiondev/utils/cn';
import { MenuButton } from '@headlessui/react';
import { memo } from 'react';

import { ReplyRestriction } from '#/components/Compose/ReplyRestriction.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useValidRestrictionTypes } from '#/hooks/useValidRestrictionTypes.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

interface ActionProps {
    hasError: boolean;
}

export const ReplyRestrictionAction = memo(function ReplyRestrictionAction({ hasError }: ActionProps) {
    const { restriction, availableSources } = useCompositePost();
    const { updateRestriction } = useComposeStateStore();
    const validTypes = useValidRestrictionTypes(availableSources);

    const disabled =
        hasError ||
        !validTypes.length ||
        (validTypes.length === 1 && validTypes[0] === RestrictionType.Everyone) ||
        availableSources.some((x) => !ENABLED_REPLY_SETTINGS_POST_SOURCES.includes(x));

    if (disabled && restriction === RestrictionType.Everyone) return null;
    if (disabled)
        return (
            <div className="flex gap-1 text-nowrap py-1 font-bold text-highlight focus:outline-none">
                <span className="text-[14px] leading-[18px]">
                    <ReplyRestrictionText type={restriction} />
                </span>
            </div>
        );

    return (
        <MoreActionMenu
            className="text-nowrap font-bold"
            disabled={hasError}
            menuButton={
                <MenuButton
                    disabled={hasError}
                    className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:bg-bg"
                >
                    {({ open }) => (
                        <>
                            <span className="text-[14px] leading-[18px]">
                                <ReplyRestrictionText type={restriction} />
                            </span>
                            <ChevronDownIcon
                                className={cn('size-4 text-highlight transition-transform', open ? '' : '-rotate-90')}
                                aria-hidden="true"
                            />
                        </>
                    )}
                </MenuButton>
            }
        >
            {({ close }) => (
                <MenuGroup className="w-[320px] p-0">
                    <ReplyRestriction
                        restriction={restriction}
                        setRestriction={(type) => {
                            updateRestriction(type);
                            close();
                        }}
                    />
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
});
