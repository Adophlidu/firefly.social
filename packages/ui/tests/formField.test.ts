import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { type FieldErrors, FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';

import { Field, FieldLabel } from '#/Field.js';
import { FormErrorText } from '#/FormErrorText.js';
import { FormField } from '#/FormField.js';
import { FormInput } from '#/FormInput.js';
import { FormTextarea } from '#/FormTextarea.js';

interface Values {
    name: string;
}

function Form({ errors, children }: { errors?: FieldErrors<Values>; children: ReactNode }) {
    const methods = useForm<Values>({ defaultValues: { name: '' }, errors });
    return createElement(FormProvider, { ...methods, children });
}

const render = (node: ReactNode, errors?: FieldErrors<Values>) =>
    renderToStaticMarkup(createElement(Form, { errors, children: node }));

const nameError: FieldErrors<Values> = { name: { type: 'required', message: 'Required' } };

const field = (control: ReactNode, props: Record<string, unknown> = {}) =>
    createElement(FormField<Values>, { name: 'name', id: 'f', label: 'Name', description: 'Hint', ...props }, control);

describe('FormField', () => {
    it('points the label at FormInput and describes it with the description', () => {
        const html = render(field(createElement(FormInput<Values>, { name: 'name' })));
        expect(html).toContain('<label for="f"');
        expect(html).toContain('id="f"');
        expect(html).toContain('aria-describedby="f-description"');
        expect(html).toContain('id="f-description"');
        expect(html).not.toContain('aria-invalid');
        expect(html).not.toContain('role="alert"');
    });

    it('adds the error to aria-describedby and renders it with role=alert while invalid', () => {
        const html = render(field(createElement(FormInput<Values>, { name: 'name' })), nameError);
        expect(html).toContain('aria-describedby="f-description f-error"');
        expect(html).toContain('aria-invalid="true"');
        expect(html).toMatch(/<p id="f-error" role="alert"[^>]*>Required<\/p>/);
    });

    it('wires FormTextarea the same way', () => {
        const html = render(field(createElement(FormTextarea<Values>, { name: 'name' })), nameError);
        expect(html).toContain('<label for="f"');
        expect(html).toContain('<textarea');
        expect(html).toContain('aria-describedby="f-description f-error"');
        expect(html).toContain('aria-invalid="true"');
    });

    it('lets the error prop replace the default error', () => {
        const html = render(
            field(createElement(FormInput<Values>, { name: 'name' }), {
                error: createElement(FormErrorText, null, 'Custom'),
            }),
            nameError,
        );
        expect(html).toContain('id="f-error"');
        expect(html).toContain('Custom');
        expect(html).not.toContain('Required');
    });
});

describe('FormInput outside a Field', () => {
    it('keeps the caller id and aria-describedby and adds no field ids', () => {
        const html = render(
            createElement(FormInput<Values>, { name: 'name', id: 'mine', 'aria-describedby': 'other' }),
            nameError,
        );
        expect(html).toContain('id="mine"');
        expect(html).toContain('aria-describedby="other"');
        expect(html).not.toContain('-error');
    });

    it('renders no id and no aria-describedby by default', () => {
        const html = render(createElement(FormInput<Values>, { name: 'name' }));
        expect(html).not.toContain(' id=');
        expect(html).not.toContain('aria-describedby');
    });

    it('keeps the caller id inside a Field and merges aria-describedby', () => {
        const html = render(
            createElement(
                Field,
                { id: 'f' },
                createElement(FieldLabel, null, 'Name'),
                createElement(FormInput<Values>, { name: 'name', id: 'mine', 'aria-describedby': 'other' }),
            ),
        );
        expect(html).toContain('id="mine"');
        expect(html).toContain('aria-describedby="other f-description"');
    });
});
