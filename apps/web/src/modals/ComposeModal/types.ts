import type { SocialSource } from '@dimensiondev/enums';

import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Channel, Post } from '#/providers/types/SocialMedia.js';
import type { Chars } from '#/types/chars.js';
import type { ComposeType, CompositePost, MediaObject } from '#/types/compose.js';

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
    /** Marks an Orb comment (published through the Firefly Lens account). */
    useFireflyLensAccount?: boolean;
    /**
     * Orb comment metadata (Lens root post): machine-readable tags + protocol/
     * position attributes. The carrier names say `lpt1` for historical reasons
     * but are protocol-generic — see `types/compose.ts`.
     */
    lpt1Tags?: string[];
    lpt1Attributes?: MetadataAttribute[];
    /**
     * Lock the compose to a plain single root post: hide the thread "+", poll,
     * schedule, and red-packet actions (media / GIF / emoji are kept), and hide
     * the draft-restore prompt + drafts button (auto-save and save-on-close are
     * kept). Used for Orb (LPT-1) comments.
     */
    lockThread?: boolean;
}

export type ComposeModalCloseProps = {
    post?: CompositePost;
} | void;
