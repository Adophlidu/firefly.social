import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';
import type { SessionClient } from '@lens-protocol/client';

import type { LensSession } from '#/providers/lens/Session.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export interface AddLensManagerModalOpenProps {
    manager: string;
    profile: Profile;
    sessionClient?: SessionClient;
    session?: LensSession;
}

export type AddLensManagerModalCloseProps = boolean | void;

export type AddLensManagerModalRefType = SingletonModalRefCreator<
    AddLensManagerModalOpenProps,
    AddLensManagerModalCloseProps
>;

export const AddLensManagerModalRef = new SingletonModal<AddLensManagerModalOpenProps, AddLensManagerModalCloseProps>();
