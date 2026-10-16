'use client';

import { ArticlePlatform, ArticleType } from '@dimensiondev/enums';
import { DocumentAddIcon } from '@dimensiondev/icons/DocumentAddIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

interface Props {
    type: ArticleType;
    platform: ArticlePlatform;
}

function ArticlePlatformName({ platform }: { platform: ArticlePlatform }) {
    switch (platform) {
        case ArticlePlatform.Limo:
            return 'Limo';
        case ArticlePlatform.Mirror:
            return 'Paragraph';
        case ArticlePlatform.Paragraph:
            return 'Paragraph';
        case ArticlePlatform.Matters:
            return 'Matters';
        default:
            safeUnreachable(platform);
            return null;
    }
}

export function ActivityCellArticleAction({ type, platform }: Props) {
    let action: ReactNode = null;
    switch (type) {
        case ArticleType.Revise:
            action = (
                <Trans>
                    <ActivityCellActionTag icon={<EditIcon width={12} height={12} />}>Revised</ActivityCellActionTag>
                    <span>
                        an article on <ArticlePlatformName platform={platform} />
                    </span>
                </Trans>
            );
            break;
        case ArticleType.Post:
            action = (
                <Trans>
                    <ActivityCellActionTag icon={<DocumentAddIcon width={12} height={12} />}>
                        Posted
                    </ActivityCellActionTag>
                    <span>
                        an article on <ArticlePlatformName platform={platform} />
                    </span>
                </Trans>
            );
            break;
        default:
            safeUnreachable(type);
            return null;
    }

    return <ActivityCellAction>{action}</ActivityCellAction>;
}
