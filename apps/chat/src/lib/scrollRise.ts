const RISE_DURATION_MS = 500;

/** The chat's motion setting, or the system's when it is unset, matching the rules in globals.css. */
function prefersReducedMotion(): boolean {
    const motion = document.documentElement.getAttribute('data-chat-motion');
    if (motion === 'reduce' || motion === 'full') return motion === 'reduce';
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scrolls to the bottom over a fixed time and returns a cancel function, or null when there is nothing to play. Unlike a native smooth
 * scroll it aims at the current bottom on every frame, so a reply growing meanwhile causes no jump.
 */
export function riseToBottom(container: HTMLElement, onEnd: () => void): (() => void) | null {
    const bottom = () => container.scrollHeight - container.clientHeight;
    // From far up the thread, skip ahead and only play the last screen.
    const distance = Math.min(bottom() - container.scrollTop, container.clientHeight);
    if (distance <= 1 || prefersReducedMotion()) {
        container.scrollTop = bottom();
        return null;
    }

    let startTime: number | undefined;
    let frame = 0;
    const step = (now: number) => {
        startTime ??= now;
        const progress = Math.min(1, (now - startTime) / RISE_DURATION_MS);
        container.scrollTop = bottom() - distance * (1 - progress) ** 3;
        if (progress < 1) frame = requestAnimationFrame(step);
        else onEnd();
    };
    container.scrollTop = bottom() - distance;
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
}
