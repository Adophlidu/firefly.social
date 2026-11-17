/** Mask-X / Firefly API envelope from TransformInterceptor. */
export interface FireflyApiResponse<T> {
    code: number;
    data?: T;
    error?: string[];
}
