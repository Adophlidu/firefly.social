import DiscordRound from '@dimensiondev/assets/discord-round.svg';
import FacebookColored from '@dimensiondev/assets/facebook-colored.svg';
import GitHub from '@dimensiondev/assets/github.svg';
import Instagram from '@dimensiondev/assets/instagram.svg';
import Medium from '@dimensiondev/assets/medium.svg';
import RedditRound from '@dimensiondev/assets/reddit-round.svg';
import TelegramRound from '@dimensiondev/assets/telegram-round.svg';
import YouTube from '@dimensiondev/assets/youtube.svg';
import { Source } from '@dimensiondev/enums';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { t } from '@lingui/core/macro';
import { skipToken, useQuery } from '@tanstack/react-query';

import { Link } from '#/components/Link.js';
import { XIcon } from '#/components/XIcon.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { twitterSocialMediaProxy } from '#/providers/twitter/SocialMedia.js';
import type { ClubUrl } from '#/providers/types/Trending.js';

interface Props {
    link: ClubUrl;
    iconSize?: number;
}

const brands = {
    discord: DiscordRound,
    facebook: FacebookColored,
    github: GitHub,
    instagram: Instagram,
    medium: Medium,
    reddit: RedditRound,
    telegram: TelegramRound,
    twitter: XIcon,
    youtube: YouTube,
    linkedin: LinkIcon,
    other: LinkIcon,
};

export function ClubLink({ link, iconSize = 16 }: Props) {
    const isTwitterLogin = useIsLogin(Source.Twitter);

    const isTwitter = link.type === 'twitter';
    const url = parseUrl(link.link);
    const handle = isTwitter ? url?.pathname.slice(1) : null;

    const { data: fireflyTwitterLink } = useQuery({
        queryKey: ['twitter', 'profile-by-handle', handle],
        enabled: isTwitterLogin && !!handle,
        queryFn: handle ? () => twitterSocialMediaProxy.getProfileByHandle(handle) : skipToken,
        select: (data) => getProfileUrl(data),
    });

    const href = fireflyTwitterLink || link.link;
    if (!href || !brands[link.type]) return null;

    const PlatformIcon = brands[link.type];

    const platformName =
        link.type === 'twitter'
            ? 'X'
            : link.type === 'other'
              ? url?.host || t`Link`
              : link.type.charAt(0).toUpperCase() + link.type.slice(1);

    return (
        <Tooltip content={fireflyTwitterLink ? `@${handle}` : url?.host} placement="top">
            <Link
                className="z-10"
                href={href}
                target={fireflyTwitterLink ? undefined : '_blank'}
                aria-label={platformName}
            >
                <PlatformIcon width={iconSize} height={iconSize} />
            </Link>
        </Tooltip>
    );
}
