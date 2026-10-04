import { describe, expect, it } from 'vitest';

import { answerFromComposer } from '#/lib/pendingQuestion.js';

const QUESTION = {
    requestId: 'req-1',
    options: [
        { id: 'apple', label: '苹果' },
        { id: 'banana', label: 'Banana' },
    ],
};

describe('answerFromComposer', () => {
    it('picks the option the text names, by id or by label', () => {
        expect(answerFromComposer(QUESTION, '苹果')).toEqual({ requestId: 'req-1', optionId: 'apple' });
        expect(answerFromComposer(QUESTION, 'banana')).toEqual({ requestId: 'req-1', optionId: 'banana' });
    });

    it('answers with free text when the question takes it', () => {
        expect(answerFromComposer(QUESTION, '荔枝')).toEqual({ requestId: 'req-1', text: '荔枝' });
    });

    it('leaves text that fits no option of a closed question to go out as a message', () => {
        expect(answerFromComposer({ ...QUESTION, allowFreeform: false }, '荔枝')).toBeUndefined();
    });

    it('ignores an empty composer', () => {
        expect(answerFromComposer(QUESTION, '')).toBeUndefined();
    });
});
