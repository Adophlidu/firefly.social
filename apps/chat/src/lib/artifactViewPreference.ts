/** localStorage key for the artifacts library layout. The parse-time script reads the same key. */
export const ARTIFACT_VIEW_STORAGE_KEY = 'firefly-chat:artifacts-view';

/**
 * Runs while the artifacts document parses, before the library skeleton paints.
 * The host drops its spinner on the SSR shell (see HOST_PAINTED_SCRIPT), which
 * is earlier than hydration, so the saved list/grid choice has to be on
 * `<html>` before that shell is shown.
 */
export const ARTIFACT_VIEW_INIT_SCRIPT = `try{var view=localStorage.getItem(${JSON.stringify(ARTIFACT_VIEW_STORAGE_KEY)});if(view==="list"||view==="grid")document.documentElement.setAttribute("data-artifacts-view",view)}catch(e){}`;
