import type {
  HyperPlugin,
  HyperClientOptions,
  UniversalResponse,
  PluginContext,
  SendRequest,
  RequestContext,
} from "@hyperttp/types";
import { InterceptorManager } from "./utils/InterceptorManager.js";
import type {
  InterceptorOptions,
  RequestInterceptor,
  ResponseInterceptor,
} from "./types/interceptors.js";

declare module "@hyperttp/types" {
  interface HyperClientOptions {
    /**
     * @ru Параметры перехватчиков, применяемые при настройке клиента.
     * @en Interceptor options applied while configuring the client.
     */
    interceptors?: InterceptorOptions;
  }

  interface PluginContext {
    /**
     * @ru Менеджер перехватчиков, созданный для данного контекста плагина.
     * @en Interceptor manager created for this plugin context.
     */
    interceptors?: InterceptorManager;
  }
}

/**
 * @ru Нормализует одиночный перехватчик или список перехватчиков для регистрации.
 * @en Normalizes one interceptor or a list of interceptors for registration.
 */
function register<T>(value: T | readonly T[] | undefined, add: (interceptor: T) => void): void {
  if (!value) return;
  (Array.isArray(value) ? value : [value]).forEach(add);
}

/**
 * @ru Создаёт плагин, применяющий зарегистрированные перехватчики запросов и ответов.
 * @en Creates a plugin that applies registered request and response interceptors.
 */
export function withInterceptors(options?: InterceptorOptions): HyperPlugin {
  let fallbackManager: InterceptorManager | undefined;

  return {
    name: "hyperttp-interceptors",
    enabled: (config: HyperClientOptions): boolean =>
      config.interceptors?.enabled ??
      options?.enabled ??
      (config.interceptors !== undefined || options !== undefined),
    setup(ctx: PluginContext): void {
      const manager = new InterceptorManager();
      fallbackManager = manager;
      const configured = ctx.config.interceptors;
      register<RequestInterceptor>(options?.request, (interceptor) =>
        manager.addRequest(interceptor),
      );
      register<ResponseInterceptor>(options?.response, (interceptor) =>
        manager.addResponse(interceptor),
      );
      register<RequestInterceptor>(configured?.request, (interceptor) =>
        manager.addRequest(interceptor),
      );
      register<ResponseInterceptor>(configured?.response, (interceptor) =>
        manager.addResponse(interceptor),
      );
      ctx.interceptors = manager;
    },
    onRequest(
      req: SendRequest,
      ctx?: PluginContext,
      reqCtx?: RequestContext,
    ): SendRequest | void | Promise<SendRequest | void> {
      try {
        const manager = ctx ? ctx.interceptors : fallbackManager;
        if (!manager?.hasRequest) return;
        return manager.applyRequest(req, ctx, reqCtx);
      } catch (error) {
        return Promise.reject(error);
      }
    },
    onResponse(
      res: UniversalResponse,
      req?: SendRequest,
      ctx?: PluginContext,
      reqCtx?: RequestContext,
    ): UniversalResponse | void | Promise<UniversalResponse | void> {
      try {
        const manager = ctx ? ctx.interceptors : fallbackManager;
        if (!manager?.hasResponse) return;
        return manager.applyResponse(res, req, ctx, reqCtx);
      } catch (error) {
        return Promise.reject(error);
      }
    },
  };
}
