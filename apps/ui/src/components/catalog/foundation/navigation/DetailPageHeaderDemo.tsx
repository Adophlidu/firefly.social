'use client';

import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { DetailPageHeader } from '@dimensiondev/ui/DetailPageHeader';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { memo, useState } from 'react';

const noop = () => {};

export const DetailPageHeaderDemo = memo(function DetailPageHeaderDemo({
    title,
    withActions = true,
    bordered,
}: {
    title: string;
    withActions?: boolean;
    bordered?: boolean;
}) {
    const [bookmarked, setBookmarked] = useState(false);

    return (
        <div className="w-full max-w-[600px] overflow-hidden rounded-lg border border-line">
            <DetailPageHeader
                sticky={false}
                bordered={bordered}
                title={title}
                onBack={noop}
                actions={
                    withActions ? (
                        <>
                            <IconButton
                                icon={BookmarkIcon}
                                label="Bookmark"
                                iconProps={bookmarked ? { variant: 'filled', className: 'text-warn' } : undefined}
                                onClick={() => setBookmarked((value) => !value)}
                            />
                            <IconButton icon={FireflyAiIcon} label="Ask Firefly AI" onClick={noop} />
                            <IconButton icon={ShareIcon} label="Share" onClick={noop} />
                        </>
                    ) : null
                }
            />
        </div>
    );
});
