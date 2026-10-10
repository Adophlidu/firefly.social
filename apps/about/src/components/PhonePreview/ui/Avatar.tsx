import { useState } from 'react';

import { type Author, C, PLATFORM_META } from '#/fixtures/phonePreview/shared.js';
import { Flex } from '#/styled-system/jsx/index.js';

type AvatarAuthor = Pick<Author, 'initials' | 'platform' | 'color' | 'emoji' | 'gradient' | 'avatar' | 'avatarFit'>;

/**
 * Profile avatar: image when available, otherwise an emoji on a gradient disc
 * or a colored circle with initials. Falls back to the author's platform color.
 */
export function Avatar({ author, size = 40 }: { author: AvatarAuthor; size?: number }) {
    const [imageFailed, setImageFailed] = useState(false);
    const background = author.gradient
        ? `linear-gradient(135deg, ${author.gradient[0]}, ${author.gradient[1]})`
        : (author.color ?? PLATFORM_META[author.platform].color);

    if (author.avatar && !imageFailed) {
        const fit = author.avatarFit ?? 'cover';
        return (
            <Flex
                flexShrink="0"
                overflow="hidden"
                style={{
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    background,
                }}
            >
                <img
                    src={author.avatar}
                    alt=""
                    style={{
                        width: '100%',
                        height: '100%',
                        objectFit: fit,
                        objectPosition: 'center',
                        padding: fit === 'contain' ? `${size * 0.08}px` : undefined,
                    }}
                    onError={() => setImageFailed(true)}
                />
            </Flex>
        );
    }

    return (
        <Flex
            align="center"
            justify="center"
            flexShrink="0"
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                background,
                color: background === '#ffffff' ? '#000' : C.textMain,
                fontSize: author.emoji ? size * 0.52 : size * 0.36,
                fontWeight: 700,
                letterSpacing: '0.02em',
                lineHeight: 1,
            }}
        >
            {author.emoji ?? author.initials}
        </Flex>
    );
}
