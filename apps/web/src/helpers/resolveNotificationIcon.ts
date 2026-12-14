import { NotificationType } from '@dimensiondev/enums';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { DollarCircleIcon } from '@dimensiondev/icons/DollarCircleIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { LayersIcon } from '@dimensiondev/icons/LayersIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { PredictionsIcon } from '@dimensiondev/icons/PredictionsIcon';
import { RepostIcon } from '@dimensiondev/icons/RepostIcon';
import { TradeIcon } from '@dimensiondev/icons/TradeIcon';
import { UserAddIcon } from '@dimensiondev/icons/UserAddIcon';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import type { FunctionComponent, SVGAttributes } from 'react';

export const resolveNotificationIcon = createLookupTableResolver<
    NotificationType,
    FunctionComponent<SVGAttributes<SVGElement>> | null
>(
    {
        [NotificationType.Reaction]: HeartIcon,
        [NotificationType.Act]: LayersIcon,
        [NotificationType.Comment]: ChatIcon,
        [NotificationType.Mirror]: RepostIcon,
        [NotificationType.Quote]: RepostIcon,
        [NotificationType.Follow]: UserAddIcon,
        [NotificationType.Mention]: ChatIcon,
        [NotificationType.Tips]: DollarCircleIcon,
        [NotificationType.Schedule]: CalendarIcon,
        [NotificationType.LikeSwap]: HeartIcon,
        [NotificationType.LikeMatters]: HeartIcon,
        [NotificationType.LikeMirror]: HeartIcon,
        [NotificationType.LikeParagraph]: HeartIcon,
        [NotificationType.LikeLimo]: HeartIcon,
        [NotificationType.LikeBets]: HeartIcon,
        [NotificationType.LikeDAO]: HeartIcon,
        // Reward notifications render via their own component (PolymarketRewardNotificationItem),
        // but the lookup table requires every NotificationType to be covered.
        [NotificationType.PredictionReward]: PredictionsIcon,
        [NotificationType.Copy]: TradeIcon,
        [NotificationType.PerpsFilled]: PerpetualsIcon,
        [NotificationType.PerpsLiquidated]: PerpetualsIcon,
        [NotificationType.PerpsNearLiq]: PerpetualsIcon,
        [NotificationType.PerpsSl]: PerpetualsIcon,
        [NotificationType.PerpsTp]: PerpetualsIcon,
        [NotificationType.Announcement]: NotificationIcon,
    },
    null,
);
