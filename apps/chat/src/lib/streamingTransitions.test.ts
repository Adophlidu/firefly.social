import { describe, expect, it, vi } from 'vitest';

import { createStreamingTransitionReporter } from '#/lib/streamingTransitions.js';

describe('createStreamingTransitionReporter', () => {
    it('reports nothing for an idle mount', () => {
        const post = vi.fn();
        const reporter = createStreamingTransitionReporter(post);

        reporter.update('', false);
        reporter.dispose();

        expect(post).not.toHaveBeenCalled();
    });

    it('reports a turn once when it starts and once when it ends', () => {
        const post = vi.fn();
        const reporter = createStreamingTransitionReporter(post);

        reporter.update('', true);
        // A brand-new chat's id arrives mid-turn: no transition.
        reporter.update('thread-1', true);
        reporter.update('thread-1', false);
        reporter.update('thread-1', false);

        expect(post.mock.calls).toEqual([
            ['', true],
            ['thread-1', false],
        ]);
    });

    it('reports the end of a running turn on unmount only', () => {
        const post = vi.fn();
        const reporter = createStreamingTransitionReporter(post);

        reporter.update('thread-1', true);
        reporter.dispose();
        reporter.dispose();

        expect(post.mock.calls).toEqual([
            ['thread-1', true],
            ['thread-1', false],
        ]);
    });
});
