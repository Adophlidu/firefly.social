export class TwitterAuthTransitionSupersededError extends Error {
    constructor() {
        super('Twitter authentication transition was superseded.');
        this.name = 'TwitterAuthTransitionSupersededError';
    }
}

export class TwitterAuthBlockedError extends Error {
    constructor() {
        super('A previous Twitter authentication change did not finish. Reload before signing in again.');
        this.name = 'TwitterAuthBlockedError';
    }
}

const TWITTER_AUTH_MUTATION_DEADLINE_MS = 8_000;
let generation = 0;
let activeLogin: { controller: AbortController; generation: number } | null = null;
let mutationTail: Promise<void> = Promise.resolve();
const blockedMutations = new Set<symbol>();
const followUpControllers = new Set<AbortController>();

function abortFollowUps(): void {
    for (const controller of followUpControllers) controller.abort(new TwitterAuthTransitionSupersededError());

    followUpControllers.clear();
}

function enqueueMutation<T>(mutation: () => Promise<T>): Promise<T> {
    const task = mutationTail.catch(() => undefined).then(mutation);
    mutationTail = task.then(
        () => undefined,
        () => undefined,
    );
    return task;
}

export function beginTwitterAuthTransition(): number {
    generation += 1;
    activeLogin?.controller.abort(new TwitterAuthTransitionSupersededError());
    abortFollowUps();
    return generation;
}

export function invalidateTwitterAuthTransitions(): void {
    generation += 1;
    activeLogin?.controller.abort(new TwitterAuthTransitionSupersededError());
    abortFollowUps();
}

export function isTwitterAuthTransitionCurrent(transition: number): boolean {
    return transition === generation;
}

export function assertTwitterAuthTransition(transition: number): void {
    if (!isTwitterAuthTransitionCurrent(transition)) throw new TwitterAuthTransitionSupersededError();
}

function assertTwitterAuthAvailable(): void {
    if (blockedMutations.size) throw new TwitterAuthBlockedError();
}

async function runBoundedMutation<T>(
    label: string,
    mutation: () => Promise<T>,
    onTimeout?: (error: TwitterAuthBlockedError) => void,
): Promise<T> {
    const mutationId = Symbol(label);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    const task = Promise.resolve().then(mutation);
    const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            timedOut = true;
            blockedMutations.add(mutationId);
            const error = new TwitterAuthBlockedError();
            onTimeout?.(error);
            reject(error);
        }, TWITTER_AUTH_MUTATION_DEADLINE_MS);
    });

    try {
        return await Promise.race([task, deadline]);
    } finally {
        if (timer) clearTimeout(timer);
        if (timedOut) {
            void task.then(
                () => blockedMutations.delete(mutationId),
                () => blockedMutations.delete(mutationId),
            );
        }
    }
}

/**
 * Serialize cookie-setting Twitter logins and reject any response from an obsolete account transition.
 * The cookie-writing phase of every mutation must honor the supplied signal. Any non-abortable work must
 * happen afterwards and re-check the signal before committing local state.
 */
export function runTwitterAuthTransition<T>(
    transition: number,
    mutation: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
    return enqueueMutation(async () => {
        assertTwitterAuthAvailable();
        assertTwitterAuthTransition(transition);
        const controller = new AbortController();
        activeLogin = { controller, generation: transition };

        try {
            const result = await runBoundedMutation(
                'twitter-auth-transition',
                () => mutation(controller.signal),
                (error) => controller.abort(error),
            );
            assertTwitterAuthTransition(transition);
            return result;
        } catch (error) {
            if (error instanceof TwitterAuthBlockedError) throw error;
            assertTwitterAuthTransition(transition);
            throw error;
        } finally {
            if (activeLogin?.generation === transition) activeLogin = null;
        }
    });
}

/**
 * Run the work that follows a cookie-setting login (publishing the account, the
 * Firefly account conflict prompt, the Firefly session) outside the serialized,
 * deadline-bounded queue. The deadline exists for stalled cookie requests: this
 * work may wait on the user and on several slow requests, and it may start
 * Twitter auth mutations of its own, which would deadlock behind a queued parent.
 * The signal aborts only when a newer transition or a cleanup supersedes this one.
 */
export async function runTwitterAuthFollowUp<T>(
    transition: number,
    task: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
    assertTwitterAuthTransition(transition);
    const controller = new AbortController();
    followUpControllers.add(controller);

    try {
        const result = await task(controller.signal);
        assertTwitterAuthTransition(transition);
        return result;
    } catch (error) {
        assertTwitterAuthTransition(transition);
        throw error;
    } finally {
        followUpControllers.delete(controller);
    }
}

/**
 * Invalidate pending logins immediately, then serialize cleanup behind any
 * request already in flight. A non-abortable NextAuth sign-out gets one
 * deadline: after that, queued/new logins fail closed until the old request
 * settles (or the page reloads), so it can neither hang the queue forever nor
 * clear a newer login's cookie later.
 */
export function runTwitterAuthCleanup<T>(mutation: () => Promise<T>): Promise<T> {
    invalidateTwitterAuthTransitions();
    return enqueueMutation(() => runBoundedMutation('twitter-auth-cleanup', mutation));
}
