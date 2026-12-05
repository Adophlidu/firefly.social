'use client';

import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { DetailPageHeader } from '@dimensiondev/ui/DetailPageHeader';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { memo, useState } from 'react';

const noop = () => {};

export const DetailPageHeaderDemo = memo(function DetailPageHeaderDemo({
    title,
    withActions = true,
    bordered,
    leading,
}: {
    title: string;
    withActions?: boolean;
    bordered?: boolean;
    /** When `menu`, show a menu IconButton instead of the back arrow. */
    leading?: 'menu';
}) {
    const [bookmarked, setBookmarked] = useState(false);

    return (
        <div className="w-full max-w-[600px] overflow-hidden rounded-lg border border-line">
            <DetailPageHeader
                sticky={false}
                bordered={bordered}
                title={title}
                onBack={leading ? undefined : noop}
                leading={
                    leading === 'menu' ? (
                        <IconButton icon={MenuIcon} label="Menu" size="lg" className="-ml-1.5" onClick={noop} />
                    ) : undefined
                }
                actions={
                    withActions ? (
                        <>
                            <IconButton
                                icon={BookmarkIcon}
                                label="Bookmark"
                                size="lg"
                                iconProps={bookmarked ? { variant: 'filled', className: 'text-warn' } : undefined}
                                onClick={() => setBookmarked((value) => !value)}
                            />
                            <IconButton icon={FireflyAiIcon} label="Ask Firefly AI" size="lg" onClick={noop} />
                            <IconButton icon={ShareIcon} label="Share" size="lg" onClick={noop} />
                        </>
                    ) : null
                }
            />
        </div>
    );
});
