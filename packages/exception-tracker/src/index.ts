/**
 * Core features
 */
export { captureException, ExceptionId } from '#/core/captureException.js';
export { initGlobalErrorHandlers } from '#/core/globalHandlers.js';
export { reportException } from '#/core/reportException.js';
export { reportExceptionServer } from '#/core/reportExceptionServer.js';

/**
 * Breadcrumbs
 */
export { installAutoBreadcrumbHooks } from '#/core/autoBreadcrumbs.js';
export { addBreadcrumb, clearBreadcrumbs, getBreadcrumbs } from '#/core/breadcrumbs.js';

/**
 * Helpers
 */
export { classifyError, isChunkLoadError, isFlightStreamError } from '#/helpers/classifyError.js';
export { getErrorMessage } from '#/helpers/getErrorMessage.js';
export { normalizeError } from '#/helpers/normalizeError.js';
export {
    clearChunkReloadGuard,
    isChunkErrorReloadExhausted,
    reloadOnceForChunkError,
} from '#/helpers/reloadOnChunkError.js';

/**
 * Configuration
 */
export {
    type ClientReportConfig,
    configureExceptionTracker,
    type ExceptionTrackerConfig,
    getExceptionTrackerConfig,
    type IgnoredErrorPattern,
    isExceptionTrackerEnabled,
    type ServerReportConfig,
    type UserContext,
} from '#/config.js';

/**
 * Types
 */
export type {
    Breadcrumb,
    BreadcrumbLevel,
    BreadcrumbType,
    ExceptionPayload,
    ExceptionServerPayload,
    ExceptionTags,
} from '#/types.js';
