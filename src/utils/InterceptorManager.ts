import type {
  PluginContext,
  RequestContext,
  SendRequest,
  UniversalResponse,
} from "@hyperttp/types";
import type { RequestInterceptor, ResponseInterceptor } from "../types/interceptors.js";

/**
 * @ru Хранит и последовательно применяет перехватчики запросов и ответов.
 * @en Stores and applies request and response interceptors in sequence.
 */
export class InterceptorManager {
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  /**
   * @ru Показывает, зарегистрирован ли хотя бы один перехватчик запроса.
   * @en Indicates whether at least one request interceptor is registered.
   */
  public hasRequest = false;
  /**
   * @ru Показывает, зарегистрирован ли хотя бы один перехватчик ответа.
   * @en Indicates whether at least one response interceptor is registered.
   */
  public hasResponse = false;

  /**
   * @ru Добавляет перехватчик, вызываемый для исходящих запросов.
   * @en Adds an interceptor invoked for outgoing requests.
   */
  addRequest(interceptor: RequestInterceptor): void {
    this.requestInterceptors.push(interceptor);
    this.hasRequest = true;
  }

  /**
   * @ru Добавляет перехватчик, вызываемый для полученных ответов.
   * @en Adds an interceptor invoked for received responses.
   */
  addResponse(interceptor: ResponseInterceptor): void {
    this.responseInterceptors.push(interceptor);
    this.hasResponse = true;
  }

  /**
   * @ru Последовательно применяет перехватчики запросов, ожидая оставшиеся только после первого Promise.
   * @en Applies request interceptors in order, awaiting the remainder only after the first Promise.
   */
  applyRequest(
    request: SendRequest,
    context?: PluginContext,
    requestContext?: RequestContext,
  ): SendRequest | Promise<SendRequest> {
    let result = request;
    for (let i = 0; i < this.requestInterceptors.length; i++) {
      const next = this.requestInterceptors[i](result, context, requestContext);
      if (next instanceof Promise) {
        return this.applyRequestAsync(i + 1, next, result, context, requestContext);
      }
      if (next) result = next;
    }
    return result;
  }

  /**
   * @ru Продолжает асинхронную цепочку перехватчиков запроса после первого Promise.
   * @en Continues the asynchronous request-interceptor chain after the first Promise.
   */
  private async applyRequestAsync(
    startIndex: number,
    currentPromise: Promise<SendRequest | void>,
    currentResult: SendRequest,
    context?: PluginContext,
    requestContext?: RequestContext,
  ): Promise<SendRequest> {
    let result = (await currentPromise) ?? currentResult;
    for (let i = startIndex; i < this.requestInterceptors.length; i++) {
      const next = this.requestInterceptors[i](result, context, requestContext);
      result = (next instanceof Promise ? await next : next) ?? result;
    }
    return result;
  }

  /**
   * @ru Последовательно применяет перехватчики ответов, ожидая оставшиеся только после первого Promise.
   * @en Applies response interceptors in order, awaiting the remainder only after the first Promise.
   */
  applyResponse(
    response: UniversalResponse,
    request?: SendRequest,
    context?: PluginContext,
    requestContext?: RequestContext,
  ): UniversalResponse | Promise<UniversalResponse> {
    let result = response;
    for (let i = 0; i < this.responseInterceptors.length; i++) {
      const nextResponse = this.responseInterceptors[i](result, request, context, requestContext);
      if (nextResponse instanceof Promise) {
        return this.applyResponseAsync(
          i + 1,
          nextResponse,
          result,
          request,
          context,
          requestContext,
        );
      }
      if (nextResponse) result = nextResponse;
    }
    return result;
  }

  /**
   * @ru Продолжает асинхронную цепочку перехватчиков ответа после первого Promise.
   * @en Continues the asynchronous response-interceptor chain after the first Promise.
   */
  private async applyResponseAsync(
    startIndex: number,
    currentPromise: Promise<UniversalResponse | void>,
    currentResult: UniversalResponse,
    request?: SendRequest,
    context?: PluginContext,
    requestContext?: RequestContext,
  ): Promise<UniversalResponse> {
    let result = (await currentPromise) ?? currentResult;
    for (let i = startIndex; i < this.responseInterceptors.length; i++) {
      const nextResponse = this.responseInterceptors[i](result, request, context, requestContext);
      result = (nextResponse instanceof Promise ? await nextResponse : nextResponse) ?? result;
    }
    return result;
  }

  /**
   * @ru Удаляет все зарегистрированные перехватчики и сбрасывает их индикаторы.
   * @en Removes all registered interceptors and resets their indicators.
   */
  clear(): void {
    this.requestInterceptors = [];
    this.responseInterceptors = [];
    this.hasRequest = false;
    this.hasResponse = false;
  }
}
