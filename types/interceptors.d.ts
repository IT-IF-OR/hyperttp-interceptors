import type { PluginContext, RequestContext, SendRequest, UniversalResponse } from "@hyperttp/types";
/**
 * @ru Параметры включения и регистрации перехватчиков запроса и ответа.
 * @en Options for enabling and registering request and response interceptors.
 */
export interface InterceptorOptions {
    /**
     * @ru Явно включает или выключает плагин.
     * @en Explicitly enables or disables the plugin.
     */
    enabled?: boolean;
    /**
     * @ru Один или несколько перехватчиков исходящего запроса.
     * @en One or more outgoing-request interceptors.
     */
    request?: RequestInterceptor | readonly RequestInterceptor[];
    /**
     * @ru Один или несколько перехватчиков полученного ответа.
     * @en One or more received-response interceptors.
     */
    response?: ResponseInterceptor | readonly ResponseInterceptor[];
}
/**
 * @ru Обрабатывает запрос и может синхронно или асинхронно вернуть его замену.
 * @en Processes a request and can synchronously or asynchronously return its replacement.
 */
export type RequestInterceptor = (request: SendRequest, context?: PluginContext, requestContext?: RequestContext) => SendRequest | void | Promise<SendRequest | void>;
/**
 * @ru Обрабатывает ответ и может синхронно или асинхронно вернуть его замену.
 * @en Processes a response and can synchronously or asynchronously return its replacement.
 */
export type ResponseInterceptor = (response: UniversalResponse, request?: SendRequest, context?: PluginContext, requestContext?: RequestContext) => UniversalResponse | void | Promise<UniversalResponse | void>;
//# sourceMappingURL=interceptors.d.ts.map