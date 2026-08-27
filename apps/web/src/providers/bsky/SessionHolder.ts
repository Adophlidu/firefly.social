import { PUBLIC_SERVICE_URL } from '#/constants/bsky.js';
import { SessionHolder } from '#/providers/base/SessionHolder.js';
import { createBskyPublicAgent, createBskySessionAgent } from '#/providers/bsky/createBskyAgent.js';
import type { BskySession } from '#/providers/bsky/Session.js';

class BskySessionHolder extends SessionHolder<BskySession> {
    private readonly _publicAgent = createBskyPublicAgent(PUBLIC_SERVICE_URL);
    private _agent = this._publicAgent;

    get agent() {
        return this._agent;
    }

    get publicAgent() {
        return this._publicAgent;
    }

    override async resumeSession(session: BskySession): Promise<void> {
        await super.resumeSession(session);
        this._agent = createBskySessionAgent();
    }

    override removeSession(): void {
        this._agent = this._publicAgent;

        super.removeSession();
    }
}

export const bskySessionHolder = new BskySessionHolder();
