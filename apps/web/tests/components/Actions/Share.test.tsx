// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { NullComponent } from '@tests/fixtures/components.js';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/envs/web', () => ({ SITE_URL: 'https://firefly.social' }));
vi.mock('@dimensiondev/ui/BottomSheet', () => ({ BottomSheet: NullComponent }));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: NullComponent }));
vi.mock('@dimensiondev/ui/MenuGroup', () => ({
    MenuGroup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));
vi.mock('@dimensiondev/ui/ShareButtonWithAnimation', () => ({ ShareButtonWithAnimation: NullComponent }));
vi.mock('@headlessui/react', () => ({
    MenuItem: ({ children }: { children: (bag: { close: () => void }) => ReactNode }) => children({ close: () => {} }),
}));
vi.mock('#/components/Actions/CopyLinkButton.js', () => ({ CopyLinkButton: NullComponent }));
vi.mock('#/components/Actions/PostWithLinkButton.js', () => ({ PostWithLinkButton: NullComponent }));
vi.mock('#/components/MoreActionMenu.js', () => ({
    MoreActionMenu: ({ button, buttonProps }: { button?: ReactNode; buttonProps?: Record<string, unknown> }) => (
        <button type="button" aria-label="More" {...buttonProps}>
            {button}
        </button>
    ),
}));
vi.mock('#/components/Prediction/openPolymarketSharePreview.js', () => ({ openPolymarketSharePreview: vi.fn() }));
vi.mock('#/components/Prediction/PolymarketShareMenuItems.js', () => ({ PolymarketShareMenuItems: NullComponent }));
vi.mock('#/helpers/getPostUrl.js', () => ({ getPostUrl: () => '/post/lens/take-1' }));
vi.mock('#/hooks/prediction/usePolymarketShareImageActions.js', () => ({
    usePolymarketShareImageActions: () => ({ isPosting: false, postWithImage: vi.fn() }),
}));
vi.mock('#/hooks/useShareUrl.js', () => ({ useShareUrl: (url: string) => url }));
vi.mock('#/hooks/useShortShareUrl.js', () => ({ useShortShareUrl: () => ({ register: vi.fn() }) }));
vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureShareIconClickEvent: vi.fn() }));
vi.mock('#/providers/telemetry/capturePostActionEvent.js', () => ({ capturePostActionEvent: vi.fn() }));

import { Share } from '#/components/Actions/Share.js';
import { ShareAction } from '#/components/Actions/ShareAction.js';
import { PredictionPositionShareButton } from '#/components/Prediction/PredictionPositionShare.js';
import type { PolymarketShareImagePayload } from '#/hooks/prediction/usePolymarketShareImageActions.js';
import type { Post } from '#/providers/types/SocialMedia.js';

afterEach(cleanup);

describe('Share action triggers', () => {
    test('Share labels its menu trigger "Share" instead of the default "More"', () => {
        const post = { postId: 'take-1', source: Source.Lens } as Post;
        render(<Share post={post} />);
        expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    });

    test('ShareAction labels its menu trigger "Share"', () => {
        render(<ShareAction link="https://firefly.social/test" register={async () => 'https://firefly.social/s'} />);
        expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    });

    test('PredictionPositionShareButton labels its menu trigger "Share"', () => {
        render(<PredictionPositionShareButton payload={{} as PolymarketShareImagePayload} />);
        expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    });
});
