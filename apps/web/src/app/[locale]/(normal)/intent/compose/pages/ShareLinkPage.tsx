'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { CharTag, FireflyPlatform } from '@dimensiondev/enums';
import { trimify } from '@dimensiondev/utils/trimify';
import { compact } from 'lodash-es';
import { useEffect, useRef } from 'react';

import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useRouter } from '#/esm/navigation.js';
import { formatSearchProfile } from '#/helpers/formatSearchProfile.js';
import { getCurrentAvailableSources } from '#/helpers/getCurrentAvailableSources.js';
import { resolveSocialSourceFromFireflyPlatform } from '#/helpers/resolveSource.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { searchIdentity } from '#/providers/firefly/endpoint/searchIdentity.js';
import type { MentionChars } from '#/types/chars.js';

const FIREFLY_MENTION: MentionChars = {
    tag: CharTag.MENTION,
    visible: true,
    content: `@thefireflyapp`,
    profiles: [
        {
            platform_id: '1583361564479889408',
            platform: FireflyPlatform.Twitter,
            handle: 'thefireflyapp',
            name: 'thefireflyapp',
            hit: true,
            score: 0,
        },
        {
            platform_id: '16823',
            platform: FireflyPlatform.Farcaster,
            handle: 'fireflyapp',
            name: 'Firefly App',
            hit: true,
            score: 0,
        },
        {
            platform_id: '0x01b000',
            platform: FireflyPlatform.Lens,
            handle: 'fireflyapp',
            name: 'fireflyapp',
            hit: true,
            score: 0,
        },
    ],
};

async function searchIdentities(query: string) {
    const data = await searchIdentity(query);
    if (!data.data.length) return [];

    return compact(data.data.map((x) => formatSearchProfile(x)));
}

interface ShareLinkProps {
    text: string;
    url: string;
    via: string;
}

async function openCompose(props: ShareLinkProps, onFinished: () => void) {
    const query = trimify(props.via || '').replace(/^@/, '');
    const matchedIdentity = query ? (await searchIdentities(query)).find((x) => x.profile.handle === query) : undefined;

    const availableSources = getCurrentAvailableSources();
    if (!availableSources.length) {
        openLoginModalWithGuard(
            matchedIdentity
                ? { source: resolveSocialSourceFromFireflyPlatform(matchedIdentity.profile.platform) }
                : undefined,
        );
        return;
    }

    await openAndWaitForCloseComposeModal({
        type: 'compose',
        source: matchedIdentity?.related
            ?.map((x) => resolveSocialSourceFromFireflyPlatform(x.platform))
            ?.filter((x) => availableSources.includes(x)),
        chars: [
            `${props.text}\n`,
            `${props.url || SITE_URL_OFFICIAL} via `,
            query
                ? {
                      tag: CharTag.MENTION,
                      visible: true,
                      content: `@${query}`,
                      profiles: matchedIdentity?.related || EMPTY_LIST,
                  }
                : FIREFLY_MENTION,
        ],
    });

    onFinished();
}

export function ShareLinkPage(props: ShareLinkProps) {
    const isLogin = useIsLogin();
    const router = useRouter();
    const abortedRef = useRef(false);

    useEffect(() => {
        abortedRef.current = false;

        openCompose(props, () => {
            if (!abortedRef.current) router.replace('/');
        });

        return () => {
            abortedRef.current = true;
        };
    }, [isLogin, props.text, props.url, props.via, router]);

    return null;
}
