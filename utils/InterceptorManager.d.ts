import type { PluginContext, RequestContext, SendRequest, UniversalResponse } from "@hyperttp/types";
import type { RequestInterceptor, ResponseInterceptor } from "../types/interceptors.js";
/**
 * @ru Хранит и последовательно применяет перехватчики запросов и ответов.
 * @en Stores and applies request and response interceptors in sequence.
 */
export declare class InterceptorManager {
    private requestInterceptors;
    private responseInterceptors;
    /**
     * @ru Показывает, зарегистрирован ли хотя бы один перехватчик запроса.
     * @en Indicates whether at least one request interceptor is registered.
     */
    hasRequest: boolean;
    /**
     * @ru Показывает, зарегистрирован ли хотя бы один перехватчик ответа.
     * @en Indicates whether at least one response interceptor is registered.
     */
    hasResponse: boolean;
    /**
     * @ru Добавляет перехватчик, вызываемый для исходящих запросов.
     * @en Adds an interceptor invoked for outgoing requests.
     */
    addRequest(interceptor: RequestInterceptor): void;
    /**
     * @ru Добавляет перехватчик, вызываемый для полученных ответов.
     * @en Adds an interceptor invoked for received responses.
     */
    addResponse(interceptor: ResponseInterceptor): void;
    /**
     * @ru Последовательно применяет перехватчики запросов, ожидая оставшиеся только после первого Promise.
     * @en Applies request interceptors in order, awaiting the remainder only after the first Promise.
     */
    applyRequest(request: SendRequest, context?: PluginContext, requestContext?: RequestContext): SendRequest | Promise<SendRequest>;
    /**
     * @ru Продолжает асинхронную цепочку перехватчиков запроса после первого Promise.
     * @en Continues the asynchronous request-interceptor chain after the first Promise.
     */
    private applyRequestAsync;
    /**
     * @ru Последовательно применяет перехватчики ответов, ожидая оставшиеся только после первого Promise.
     * @en Applies response interceptors in order, awaiting the remainder only after the first Promise.
     */
    applyResponse(response: UniversalResponse, request?: SendRequest, context?: PluginContext, requestContext?: RequestContext): UniversalResponse | Promise<UniversalResponse>;
    /**
     * @ru Продолжает асинхронную цепочку перехватчиков ответа после первого Promise.
     * @en Continues the asynchronous response-interceptor chain after the first Promise.
     */
    private applyResponseAsync;
    /**
     * @ru Удаляет все зарегистрированные перехватчики и сбрасывает их индикаторы.
     * @en Removes all registered interceptors and resets their indicators.
     */
    clear(): void;
}
//# sourceMappingURL=InterceptorManager.d.ts.map