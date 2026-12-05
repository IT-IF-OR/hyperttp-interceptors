import type { HyperPlugin } from "@hyperttp/types";
import { InterceptorManager } from "./utils/InterceptorManager.js";
import type { InterceptorOptions } from "./types/interceptors.js";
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
 * @ru Создаёт плагин, применяющий зарегистрированные перехватчики запросов и ответов.
 * @en Creates a plugin that applies registered request and response interceptors.
 */
export declare function withInterceptors(options?: InterceptorOptions): HyperPlugin;
//# sourceMappingURL=plugin.d.ts.map