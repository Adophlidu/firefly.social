'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { ActionType } from '@dimensiondev/enums';
import { FALLBACK_RECTANGLE_DARK, FALLBACK_RECTANGLE_LIGHT } from '@dimensiondev/ui/fallbackImages';
import { FrameCard } from '@dimensiondev/ui/post-links/FrameCard';

import { Link } from '#/components/Link.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { getSessionFromStorageBySource } from '#/helpers/getSessionFromStorage.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type { FrameButton, FrameV1 } from '#/types/frame.js';

interface CardProps {
    frame: FrameV1;
    source: SocialSource;
    readonly?: boolean;
    loading?: boolean;
    onButtonClick?: (button: FrameButton, input?: string) => Promise<void>;
}

export function Card({ frame, source, readonly = false, loading = false, onButtonClick }: CardProps) {
    const isDarkMode = useIsDarkMode();
    return (
        <FrameCard
            frame={frame}
            readonly={readonly}
            loading={loading}
            fallbackSrc={isDarkMode ? FALLBACK_RECTANGLE_DARK : FALLBACK_RECTANGLE_LIGHT}
            LinkComponent={Link}
            onButtonClick={async (button, input) => {
                if (readonly || loading) return;

                if (button.action === ActionType.Post) {
                    const session = getSessionFromStorageBySource(source);
                    if (!session) {
                        openLoginModalWithGuard({ source });
                        return;
                    }
                }

                await onButtonClick?.(button, input);
            }}
        />
    );
}
