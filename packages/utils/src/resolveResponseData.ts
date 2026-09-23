/** The `{ success, data | error }` envelope Firefly's own API routes and workers respond with. */
export type ResponseJson<T> =
    | {
          success: true;
          data: T;
      }
    | {
          success: false;
          error: {
              code: number;
              message: string;
          };
      };

export function resolveResponseData<T>(response: ResponseJson<T>, message?: string): T {
    if (!response.success) {
        throw new Error(message || response.error.message || 'Failed to resolve response data.');
    }
    return response.data;
}
