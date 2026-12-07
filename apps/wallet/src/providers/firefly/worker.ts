import type { ServerErrorCodes } from '@dimensiondev/enums';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { isValidDomainEthereum } from '@dimensiondev/web3/utils/isValidDomain';
import { bskyWorker, ensWorker } from '@dimensiondev/workers-client';

type ResponseJson<T> =
    | {
          success: true;
          data: T;
      }
    | {
          success: false;
          error: {
              code: ServerErrorCodes;
              message: string;
          };
      };

type LookupResponse = ResponseJson<{
    address: string | null;
}>;

type ReverseResponse = ResponseJson<{
    domain: string | null;
}>;

class FireflyWorkerEndpoint {
    /** Reads the address from the chain. Throws when that fails, so a failure never looks like "not found". */
    async lookupRealtime(domain: string, options?: { signal?: AbortSignal }): Promise<string | null> {
        const res = await ensWorker.ens.lookup.realtime.$get(
            { query: { domain } },
            { init: { signal: options?.signal } },
        );
        // The worker answers 400 only for a name ENS cannot normalize.
        if (res.status === 400) return null;
        if (!res.ok) throw new Error(`Failed to resolve ENS name: ${res.status}`);
        const data = (await res.json()) as LookupResponse;
        if (!data.success) throw new Error(data.error.message);
        return data.data.address?.toLowerCase() || null;
    }

    async convertBskyHandleToDid(handle: string) {
        const res = await bskyWorker.bsky.identity['resolve-handle'].$get({ query: { handle } });
        const response = (await res.json()) as ResponseJson<{ did: string }>;
        if (!response.success) return null;
        return response.data.did;
    }

    async reverse(address: string): Promise<string | null> {
        if (!isValidAddressEthereum(address)) return null;
        const res = await ensWorker.ens.reverse.$get({ query: { address } });
        const data = (await res.json()) as ReverseResponse;
        if (!data.success) return null;

        const domain = data.data.domain;
        if (!domain) return null;

        if (isValidDomainEthereum(domain)) return domain.toLowerCase();

        const fallback = `${domain}.eth`;
        return isValidDomainEthereum(fallback) ? fallback.toLowerCase() : null;
    }
}

export const fireflyWorkerEndpoint = new FireflyWorkerEndpoint();
