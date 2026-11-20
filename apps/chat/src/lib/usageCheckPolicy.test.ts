import { resolveUsageCheck } from '@dimensiondev/ai-quota/usageCheckPolicy';
import { describe, expect, it } from 'vitest';

describe('resolveUsageCheck', () => {
    it('replays cache on session open without warning', () => {
        expect(resolveUsageCheck('session_open')).toEqual({
            refresh: false,
            evaluateWarning: false,
            applyLimit: true,
        });
    });

    it('refreshes and warns on a new chat first send', () => {
        expect(resolveUsageCheck('new_chat_first_send')).toEqual({
            refresh: 'throttled',
            evaluateWarning: true,
            applyLimit: true,
        });
    });

    it('does nothing on later sends in the same chat', () => {
        expect(resolveUsageCheck('later_send')).toEqual({
            refresh: false,
            evaluateWarning: false,
            applyLimit: false,
        });
    });

    it('force-refreshes after an agent turn without warning', () => {
        expect(resolveUsageCheck('agent_turn_complete')).toEqual({
            refresh: 'force',
            evaluateWarning: false,
            applyLimit: true,
        });
    });

    it('applies limit on a host quota push without warning by default', () => {
        expect(resolveUsageCheck('quota_push')).toEqual({
            refresh: false,
            evaluateWarning: false,
            applyLimit: true,
        });
    });
});
