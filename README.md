# @hyperttp/interceptors

> [English](https://github.com/IT-IF-OR/hyperttp-interceptors) · [Русский](https://github.com/IT-IF-OR/hyperttp-interceptors/blob/main/lang/ru/README.md)

Sequential request and response interceptors for Hyperttp's protocol-neutral
`SendRequest`, `UniversalResponse`, and `RequestContext` values.

## Installation

```bash
npm install @hyperttp/interceptors
# or
bun add @hyperttp/interceptors
```

The current peer dependency is `@hyperttp/types ^0.5.8`. Install `@hyperttp/core`
separately for the registration example below.

## Usage

Register explicitly when using `@hyperttp/core`. This configures hooks only;
sending requests also requires a protocol and transport.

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

The public option names are `request` and `response`, not `onRequest`/`onResponse`.
The exported options type is **`InterceptorOptions`**. There is no error-interceptor
option or `onError` hook in this plugin; use a separate core plugin for error recovery.
Importing the package alone does not register it.

## Options and registration

| Option | Behavior |
| --- | --- |
| `enabled` | Explicit activation override; see precedence below. |
| `request` | One `RequestInterceptor` or a readonly array. |
| `response` | One `ResponseInterceptor` or a readonly array. |

Activation checks `config.interceptors.enabled`, then factory `options.enabled`,
then whether either configuration object exists. Thus `withInterceptors()` with
no client configuration is disabled, while `withInterceptors({})` enables an empty
manager. Explicit false overrides the presence of callbacks.

Setup creates a manager for the plugin context at `context.interceptors`. It
registers factory request/response handlers first, then `config.interceptors`
handlers. These lists are **appended**, not merged or deduplicated; supplying the
same callback through both paths runs it twice.

`HyperClient` from `hyperttp` registers this plugin automatically and currently
passes its `interceptors` configuration as factory options too. The append rule
therefore also applies to those configured callbacks. The explicit core example
above supplies handlers through one path only.

## Callback contract and ordering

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

Request callbacks receive `(request, context?, requestContext?)`; response callbacks
receive `(response, request?, context?, requestContext?)`. Context arguments can be
absent when invoking the manager/hooks directly.

Both lists execute in registration order, not reverse order. Return a replacement
request/response or `Promise` of one to pass it to the next callback. Returning
`void`/`undefined` preserves the current value. Async callbacks are awaited
sequentially; they are not run in parallel. Request callbacks replace requests,
not responses: they do not implement response short-circuiting.

## Hook execution and errors

Request and response hooks return synchronous results directly when all registered
interceptors are synchronous. The manager switches to a Promise chain when a callback
returns an `instanceof Promise` value; use ordinary Promises or `async` functions,
not arbitrary thenables. Callback order and replacements are preserved.

A thrown exception or rejected Promise stops the remaining callbacks. Plugin hooks
turn synchronous exceptions into rejected Promises; direct synchronous manager calls
can throw. When invoking hooks directly, use `await hook(...)` or
`Promise.resolve(hook(...))` instead of assuming `.then()` exists. Synchronous hooks
no longer introduce the microtask boundary of the previous always-async wrappers.

## Standalone manager

`InterceptorManager` can be used without a core:

```ts
import { InterceptorManager } from "@hyperttp/interceptors";

const manager = new InterceptorManager();
manager.addRequest((request) => ({ ...request, metadata: { inspected: true } }));
const request = await manager.applyRequest({ protocol: "rest", input: {} });
manager.clear();
```

It exposes `addRequest`, `addResponse`, `applyRequest`, `applyResponse`, `clear`,
and `hasRequest`/`hasResponse`. `applyResponse(response, request?, context?, requestContext?)`
uses the same chaining rules. Empty chains return the original value; `clear()`
removes both lists and resets their flags. There is no individual removal/ejection API.

## Testing

Install development dependencies with `bun install`. Install Node.js, Bun, and Deno, then provision Chromium once with `bunx playwright install chromium` (CI hosts may also need `bunx playwright install-deps chromium`). Deno runs with full permissions (`-A`) and uses the existing local `node_modules`.

Run the same shared test suite in Node.js, Bun, Deno, and real headless Chromium. The browser config merges the base config without Node polyfills or test exclusions.

```sh
bun run test:node
bun run test:bun
bun run test:deno
bun run test:browser
bun run test:all
```

## License

MIT © dirold2
