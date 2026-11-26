import type { SocialSource } from '@dimensiondev/enums';

import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Channel, Post } from '#/providers/types/SocialMedia.js';
import type { Chars } from '#/types/chars.js';
import type { ComposeKind, ComposeType, CompositePost, MediaObject } from '#/types/compose.js';

export interface ComposeModalOpenProps {
    type?: ComposeType;
    chars?: Chars;
    embeds?: string[];
    images?: MediaObject[];
    source?: SocialSource | SocialSource[];
    post?: Post | null;
    channel?: Channel | null;
    initialPath?: string;
    isFailedSchedulePost?: boolean;
    isAnonymous?: boolean;
    disabledSources?: SocialSource[];
    disableSchedule?: boolean;
    /** Publish through the Firefly Lens account (a Take or a Take reply today). */
    useFireflyLensAccount?: boolean;
    /** Marks a Take or a Take reply for the composer's presentation (`isTakeCompose`). */
    composeKind?: ComposeKind;
    /**
     * Take metadata: machine-readable tags + protocol/position attributes —
     * see `types/compose.ts`.
     */
    takeTags?: string[];
    takeAttributes?: MetadataAttribute[];
    /**
     * Lock the compose to a plain single root post: hide the thread "+", poll,
     * schedule, and red-packet actions (media / GIF / emoji are kept), and hide
     * the draft-restore prompt + drafts button (auto-save and save-on-close are
     * kept). Used for Takes and Take replies.
     */
    lockThread?: boolean;
}

export type ComposeModalCloseProps = {
    post?: CompositePost;
} | void;
