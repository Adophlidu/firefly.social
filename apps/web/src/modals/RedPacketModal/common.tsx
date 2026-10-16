import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { RepostIcon } from '@dimensiondev/icons/RepostIcon';
import { UserAddIcon } from '@dimensiondev/icons/UserAddIcon';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { RequirementType } from '#/providers/types/FireflyRedPacket.js';

export const REQUIREMENT_TITLE_MAP: Record<RequirementType, ReactNode> = {
    [RequirementType.Follow]: <Trans>Follow me</Trans>,
    [RequirementType.Like]: <Trans id="action-like">Like</Trans>,
    [RequirementType.Repost]: <Trans>Repost</Trans>,
    [RequirementType.Comment]: <Trans>Comment</Trans>,
};

export const REQUIREMENT_ICON_MAP: Record<RequirementType, React.FunctionComponent<React.SVGAttributes<SVGElement>>> = {
    [RequirementType.Follow]: UserAddIcon,
    [RequirementType.Like]: HeartIcon,
    [RequirementType.Repost]: RepostIcon,
    [RequirementType.Comment]: ChatIcon,
};
