import { classifyError, ExceptionId, isFlightStreamError } from '@dimensiondev/exception-tracker';
import { describe, expect, test } from 'vitest';

describe('isFlightStreamError', () => {
    test('recognizes the real production message (React #412, truncated RSC stream)', () => {
        expect(isFlightStreamError('Minified React error #412; visit https://react.dev/errors/412?invokedIn=...')).toBe(
            true,
        );
    });

    test('recognizes the dev-build message', () => {
        expect(isFlightStreamError('Connection closed.')).toBe(true);
    });

    test('accepts an Error instance, not just a string', () => {
        expect(isFlightStreamError(new Error('Minified React error #412; visit https://react.dev/errors/412'))).toBe(
            true,
        );
        expect(isFlightStreamError(new Error('Connection closed.'))).toBe(true);
    });

    test.each([
        ['hydration text mismatch #418', 'Minified React error #418; visit https://react.dev/errors/418'],
        ['hydration mismatch #425', 'Minified React error #425; visit https://react.dev/errors/425'],
        ['render error #423', 'Minified React error #423; visit https://react.dev/errors/423'],
        ['unrelated runtime error', 'TypeError: Cannot read properties of undefined'],
        ['empty string', ''],
        ['partial dev message without the period', 'Connection closed'],
        ['similar network message', 'Connection closed by peer.'],
    ])('returns false for non-flight errors: %s', (_name, message) => {
        expect(isFlightStreamError(message)).toBe(false);
    });

    test('a hypothetical #4120 must not match #412', () => {
        expect(isFlightStreamError('Minified React error #4120')).toBe(false);
    });
});

describe('classifyError', () => {
    test('classifies a Flight stream error as FLIGHT_STREAM_ERROR', () => {
        expect(classifyError(new Error('Minified React error #412; visit https://react.dev/errors/412'))).toBe(
            ExceptionId.FLIGHT_STREAM_ERROR,
        );
        expect(classifyError(new Error('Connection closed.'))).toBe(ExceptionId.FLIGHT_STREAM_ERROR);
    });

    test('chunk-load errors keep priority over flight-stream classification', () => {
        expect(classifyError(new Error('Failed to load chunk /_next/static/chunks/x.js'))).toBe(
            ExceptionId.CHUNK_LOAD_ERROR,
        );
    });

    test('unrelated errors still fall through to the default', () => {
        expect(classifyError(new Error('boom'))).toBe(ExceptionId.RUNTIME_ERROR);
    });
});
