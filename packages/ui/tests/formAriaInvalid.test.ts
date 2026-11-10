import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { type FieldErrors, FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';

import { FormInput } from '#/FormInput.js';
import { FormTextarea } from '#/FormTextarea.js';

interface Values {
    name: string;
}

function Form({ errors, children }: { errors?: FieldErrors<Values>; children: ReactNode }) {
    const methods = useForm<Values>({ defaultValues: { name: '' }, errors });
    return createElement(FormProvider, { ...methods, children });
}

const render = (field: ReactNode, errors?: FieldErrors<Values>) =>
    renderToStaticMarkup(createElement(Form, { errors, children: field }));

const nameError: FieldErrors<Values> = { name: { type: 'required', message: 'Required' } };

describe('aria-invalid on form fields', () => {
    it('marks FormInput invalid only while its field has an error', () => {
        expect(render(createElement(FormInput<Values>, { name: 'name' }))).not.toContain('aria-invalid');
        expect(render(createElement(FormInput<Values>, { name: 'name' }), nameError)).toContain('aria-invalid="true"');
    });

    it('marks FormTextarea invalid only while its field has an error', () => {
        expect(render(createElement(FormTextarea<Values>, { name: 'name' }))).not.toContain('aria-invalid');
        expect(render(createElement(FormTextarea<Values>, { name: 'name' }), nameError)).toContain(
            'aria-invalid="true"',
        );
    });
});
