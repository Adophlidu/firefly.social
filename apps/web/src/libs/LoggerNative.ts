import { IS_PRODUCTION } from '@dimensiondev/constants';

export class LoggerNative {
    assert(condition: unknown, message: string): void {
        if (!condition) throw new Error(message);
    }

    debug(message: string, ...args: unknown[]): void {
        if (!IS_PRODUCTION) {
            console.debug(`[DEBUG] ${message}`, ...args);
        }
    }

    info(message: string, ...args: unknown[]): void {
        console.info(`[INFO] ${message}`, ...args);
    }

    warn(message: string, ...args: unknown[]): void {
        console.warn(`[WARN] ${message}`, ...args);
    }

    error(message: string, error?: Error | unknown, ...args: unknown[]): void {
        console.error(`[ERROR] ${message}`, error, ...args);
    }
}

export const logger = new LoggerNative();
