import { AbortError } from '@dimensiondev/utils/error';
import { useEffect, useRef } from 'react';

class Controller {
    private controller: AbortController | null = null;

    constructor() {
        this.controller = new AbortController();
    }

    get signal() {
        return this.controller?.signal;
    }

    abort() {
        this.controller?.abort(new AbortError());
    }

    renew() {
        this.controller?.abort();
        this.controller = new AbortController();
    }
}

export function useAbortController() {
    const controllerRef = useRef(new Controller());

    useEffect(() => {
        const controller = controllerRef.current;
        return () => {
            controller.abort();
        };
    }, []);

    return controllerRef;
}
