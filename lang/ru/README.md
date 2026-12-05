# @hyperttp/interceptors

> [English](https://github.com/IT-IF-OR/hyperttp-interceptors) · [Русский](https://github.com/IT-IF-OR/hyperttp-interceptors/blob/main/lang/ru/README.md)

Последовательные перехватчики запросов и ответов Hyperttp для протокол-независимых
значений `SendRequest`, `UniversalResponse` и `RequestContext`.

## Установка

```bash
npm install @hyperttp/interceptors
# или
bun add @hyperttp/interceptors
```

Текущая peer-зависимость — `@hyperttp/types ^0.5.8`. Для примера регистрации ниже
отдельно установите `@hyperttp/core`.

## Использование

При использовании `@hyperttp/core` зарегистрируйте плагин явно. Это настраивает
только hooks; для отправки запросов также нужны протокол и транспорт.

```ts
import { HyperCore } from "@hyperttp/core";
import { withInterceptors } from "@hyperttp/interceptors";

const core = new HyperCore();
core.use(withInterceptors({
  request: [
    (request) => ({
      ...request,
      metadata: { ...request.metadata, traceLabel: "example" },
    }),
    (request, _context, requestContext) => {
      console.log(request.protocol, requestContext?.requestId);
    },
  ],
  response: (response) => {
    console.log(response.status);
  },
}));
```

Публичные параметры называются `request` и `response`, а не `onRequest`/`onResponse`.
Экспортируемый тип настроек — **`InterceptorOptions`**. Параметра перехвата ошибок
или hook `onError` у плагина нет; для восстановления используйте отдельный плагин ядра.
Один только импорт пакета не регистрирует его.

## Настройки и регистрация

| Параметр | Поведение |
| --- | --- |
| `enabled` | Явное управление активацией; приоритет описан ниже. |
| `request` | Один `RequestInterceptor` или readonly-массив. |
| `response` | Один `ResponseInterceptor` или readonly-массив. |

Активация проверяет `config.interceptors.enabled`, затем `options.enabled` фабрики,
затем наличие хотя бы одного объекта настроек. Поэтому `withInterceptors()` без
настроек клиента отключён, а `withInterceptors({})` включает пустой менеджер.
Явное false имеет приоритет над наличием обработчиков.

При настройке создаётся менеджер контекста плагина в `context.interceptors`.
Сначала регистрируются request/response-обработчики фабрики, затем обработчики
`config.interceptors`. Списки **дополняются**, а не объединяются с удалением
дубликатов: одна функция, переданная обоими способами, выполняется дважды.

`HyperClient` из `hyperttp` регистрирует плагин автоматически и сейчас также
передаёт свои настройки `interceptors` как параметры фабрики. Правило дополнения
поэтому относится и к этим настроенным обработчикам. В явном примере с ядром
выше обработчики передаются только одним способом.

## Контракт и порядок вызова

```ts
import type {
  RequestInterceptor,
  ResponseInterceptor,
} from "@hyperttp/interceptors";

const requestLogger: RequestInterceptor = (request, context, requestContext) => {
  console.log(request.protocol, requestContext?.requestId);
};

const responseLogger: ResponseInterceptor = (response, request, context, requestContext) => {
  console.log(response.status, request?.protocol, requestContext?.requestId);
};
```

Обработчики запроса получают `(request, context?, requestContext?)`, обработчики
ответа — `(response, request?, context?, requestContext?)`. При прямом вызове
менеджера/hooks контексты могут отсутствовать.

Оба списка выполняются в порядке регистрации, а не в обратном. Верните замену
запроса/ответа или `Promise` с ней для следующего обработчика. `void`/`undefined`
сохраняет текущее значение. Асинхронные обработчики ожидаются последовательно,
не параллельно. Обработчики запроса заменяют запрос, а не ответ: они не реализуют
раннее завершение запроса готовым ответом.

## Выполнение hooks и ошибки

Hooks запросов и ответов возвращают результат синхронно, если все зарегистрированные
перехватчики синхронны. Менеджер переходит к цепочке Promise, когда функция возвращает
значение `instanceof Promise`; используйте обычные Promise или `async`-функции,
а не произвольные thenable-объекты. Порядок вызовов и замены сохраняются.

Исключение или отклонённый Promise останавливает оставшиеся обработчики. Hooks
плагина превращают синхронные исключения в отклонённые Promise; прямые синхронные
вызовы менеджера могут выбросить исключение. При прямом вызове hooks используйте
`await hook(...)` или `Promise.resolve(hook(...))`, не предполагая наличие `.then()`.
Синхронные hooks больше не добавляют границу микрозадачи прежних always-async обёрток.

## Отдельный менеджер

`InterceptorManager` можно использовать без ядра:

```ts
import { InterceptorManager } from "@hyperttp/interceptors";

const manager = new InterceptorManager();
manager.addRequest((request) => ({ ...request, metadata: { inspected: true } }));
const request = await manager.applyRequest({ protocol: "rest", input: {} });
manager.clear();
```

Доступны `addRequest`, `addResponse`, `applyRequest`, `applyResponse`, `clear`
и `hasRequest`/`hasResponse`. `applyResponse(response, request?, context?, requestContext?)`
использует те же правила цепочки. Пустая цепочка возвращает исходное значение;
`clear()` удаляет оба списка и сбрасывает флаги. API удаления отдельного обработчика нет.

## Тестирование

Установите зависимости разработки: `bun install`. Установите Node.js, Bun и Deno, затем один раз установите Chromium: `bunx playwright install chromium` (в CI могут также потребоваться системные зависимости: `bunx playwright install-deps chromium`). Deno запускается с полными разрешениями (`-A`) и использует существующий локальный `node_modules`.

Один и тот же общий набор тестов запускается в Node.js, Bun, Deno и настоящем headless Chromium. Конфигурация браузера объединяется с базовой без полифиллов Node и исключения тестов.

```sh
bun run test:node
bun run test:bun
bun run test:deno
bun run test:browser
bun run test:all
```

## Лицензия

MIT © dirold2
