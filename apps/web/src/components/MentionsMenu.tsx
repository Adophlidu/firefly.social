import { SORTED_CROSS_AT_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { FireflyPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import type { Profile } from '@dimensiondev/types/firefly';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { cn } from '@dimensiondev/utils/cn';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import type { LexicalEditor } from 'lexical';
import { compact, first } from 'lodash-es';
import { useMemo } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { openAndWaitForCloseEditCrossAtModal } from '#/controllers/openEditCrossAtModal.js';
import { resolveSocialSourceFromFireflyPlatform } from '#/helpers/resolveSource.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';

interface MentionsMenuProps {
    profiles: Profile[];
    text: string;
    editor: LexicalEditor;
    isDarkMode: boolean;
    onEdit: (text: string, result: Profile[]) => void;
}

export function MentionsMenu({ editor, text, isDarkMode, onEdit, ...props }: MentionsMenuProps) {
    const compositePost = useCompositePost();
    const profiles = useMemo(() => {
        return (
            props.profiles.filter((x) =>
                compositePost.availableSources.includes(resolveSocialSourceFromFireflyPlatform(x.platform)),
            ) || []
        );
    }, [compositePost.availableSources, props.profiles]);

    const [, handleEdit] = useAsyncFn(
        async (close: () => void) => {
            const result = await openAndWaitForCloseEditCrossAtModal({
                profiles: profiles.filter((x) => x.platform !== FireflyPlatform.Wallet),
            });
            if (result && editor) {
                editor.update(() => {
                    const handles = compact(
                        SORTED_CROSS_AT_SOCIAL_SOURCES.map((source) => {
                            const profile = result.find(
                                (x) => resolveSocialSourceFromFireflyPlatform(x.platform) === source,
                            );
                            if (!profile) return;
                            return profile.handle;
                        }),
                    );
                    const targetHandle = first(handles);
                    const newText = (!targetHandle?.startsWith('@') ? `@${targetHandle}` : targetHandle) || text;
                    onEdit(newText, result);
                });
            }
            close();
        },
        [editor, onEdit, profiles, text],
    );

    if (!compositePost || profiles.length === 0) return text;

    return (
        <MoreActionMenu
            menuAs="span"
            className="relative"
            loginRequired={false}
            mobilePresentation="menu"
            menuOnClick={stopPropagation}
            menuButton={
                <HeadlessMenuButton
                    data-focus={false}
                    data-autofocus={false}
                    as="span"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-secondaryLine bg-white py-1 pl-1 pr-[6px] leading-4 text-highlight dark:bg-black"
                >
                    <span className="flex items-center -space-x-1">
                        {profiles.map(({ platform, handle }, index) => {
                            if (!handle) return null;
                            return platform === FireflyPlatform.Wallet ? null : (
                                <span
                                    title={`@${handle}`}
                                    className={cn('inline-flex items-center', {
                                        '-ml-1': index > 0 && profiles.length > 1,
                                    })}
                                    key={index}
                                >
                                    <SocialSourceIcon
                                        source={resolveSocialSourceFromFireflyPlatform(platform)}
                                        size={16}
                                    />
                                </span>
                            );
                        })}
                    </span>
                    <span className="text-highlight">{text}</span>
                </HeadlessMenuButton>
            }
        >
            {({ close }) => (
                <MenuGroup anchor="bottom">
                    {profiles
                        .filter((x) => x.platform !== FireflyPlatform.Wallet && !!x.handle)
                        .map(({ platform, handle, platform_id }) => (
                            <MenuItem key={platform_id}>
                                <MenuButton className="group w-[220px]" onClick={() => handleEdit(close)}>
                                    <SocialSourceIcon
                                        square
                                        isDark={isDarkMode}
                                        source={resolveSocialSourceFromFireflyPlatform(platform)}
                                        size={16}
                                        className="min-w-4"
                                    />
                                    <span className="truncate font-bold leading-[22px] text-main">@{handle}</span>
                                    <EditIcon className="!ml-auto hidden size-4 shrink-0 text-main group-hover:block" />
                                </MenuButton>
                            </MenuItem>
                        ))}
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
}
