// Frame API shapes are defined in @dimensiondev/miniapps/types; this module stays
// as the app-side entry point so existing `#/types/frame.js` consumers keep working.
export type {
    Frame,
    FrameButton,
    FrameInput,
    FrameV1,
    FrameV2,
    Index,
    LinkDigestedResponse,
    RedirectUrlResponse,
} from '@dimensiondev/miniapps/types';
export { MethodType } from '@dimensiondev/miniapps/types';
