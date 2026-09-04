// The Frame API shapes are defined once in @dimensiondev/miniapps/types (a
// dependency-free type module) and re-exported here so `@dimensiondev/workers-frame`
// stays their public entry point for the rest of the monorepo.
export type {
    FarcasterManifest,
    Frame,
    FrameButton,
    FrameConfig,
    FrameImage,
    FrameInput,
    FrameV1,
    FrameV2,
    Index,
    LinkDigestedResponse,
} from '@dimensiondev/miniapps/types';
