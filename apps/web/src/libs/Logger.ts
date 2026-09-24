import pino from 'pino';

const SENSITIVE_KEYS = [
    'token',
    'secret',
    'authorization',
    'Authorization',
    'cookie',
    'Cookie',
    'password',
    'privateKey',
];

// A pino wildcard matches exactly one level, so spell out the shapes this logger emits
// (`{ args: [...] }`, `{ err }`, `{ error }`) down to three levels. pino's browser build
// ignores `redact`, so it is only configured on the server.
const REDACT_PATHS = [
    ...['args[*]', 'args[*].*', 'args[*].*.*', 'err', 'err.*', 'err.*.*', 'error', 'error.*', 'error.*.*'].flatMap(
        (prefix) => SENSITIVE_KEYS.map((key) => `${prefix}.${key}`),
    ),
    'req.headers.authorization',
    'req.headers.cookie',
];

const pinoLogger = pino({
    level: process.env.LOG_LEVEL || 'info',
    ...(typeof window === 'undefined' ? { redact: { paths: REDACT_PATHS, censor: '[Redacted]' } } : {}),
});

export class Logger {
    assert(condition: unknown, message: string): void {
        if (!condition) throw new Error(message);
    }

    debug(message: string, ...args: unknown[]): void {
        pinoLogger.debug({ args }, message);
    }

    info(message: string, ...args: unknown[]): void {
        pinoLogger.info({ args }, message);
    }

    warn(message: string, ...args: unknown[]): void {
        pinoLogger.warn({ args }, message);
    }

    error(message: string, error?: Error | unknown, ...args: unknown[]): void {
        if (error instanceof Error) {
            pinoLogger.error({ err: error, args }, message);
        } else {
            pinoLogger.error({ error, args }, message);
        }
    }
}

export const logger = new Logger();
