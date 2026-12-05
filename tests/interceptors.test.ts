import { describe, expect, it, vi } from "vitest";
import type {
  HyperClientOptions,
  PluginContext,
  RequestContext,
  SendRequest,
  UniversalResponse,
} from "@hyperttp/types";
import { InterceptorManager, withInterceptors } from "../src/index.js";

const request: SendRequest = {
  protocol: "acme-rpc",
  input: { operation: "lookup", value: 1 },
  metadata: { tenant: "one" },
};
const response: UniversalResponse = {
  protocol: "acme-rpc",
  ok: true,
  status: 7,
  headers: {},
  data: { value: 1 },
};
const requestContext: RequestContext = {
  requestId: "request-1",
  startTime: 1,
  meta: { trace: true },
  state: {},
};

function pluginContext(config: HyperClientOptions = {}): PluginContext {
  return { config, core: {} } as PluginContext;
}

describe("InterceptorManager", () => {
  it("chains sync and async custom-protocol request interceptors", async () => {
    const manager = new InterceptorManager();
    manager.addRequest((current) => ({
      ...current,
      input: { ...(current.input as object), sync: true },
    }));
    manager.addRequest(async (current) => ({
      ...current,
      input: { ...(current.input as object), async: true },
    }));
    manager.addRequest(() => undefined);

    await expect(manager.applyRequest(request)).resolves.toMatchObject({
      protocol: "acme-rpc",
      input: { operation: "lookup", value: 1, sync: true, async: true },
    });
  });

  it("chains sync and async response interceptors", async () => {
    const manager = new InterceptorManager();
    manager.addResponse((current) => ({ ...current, data: { sync: current.data } }));
    manager.addResponse(async (current) => ({ ...current, data: { async: current.data } }));

    await expect(manager.applyResponse(response)).resolves.toMatchObject({
      protocol: "acme-rpc",
      data: { async: { sync: { value: 1 } } },
    });
  });

  it("clears registrations and flags", () => {
    const manager = new InterceptorManager();
    manager.addRequest(() => undefined);
    manager.addResponse(() => undefined);
    manager.clear();
    expect(manager.hasRequest).toBe(false);
    expect(manager.hasResponse).toBe(false);
    expect(manager.applyRequest(request)).toBe(request);
    expect(manager.applyResponse(response)).toBe(response);
  });
});

describe("withInterceptors", () => {
  it("returns synchronous replacements directly and preserves callback order", () => {
    const replacement = { ...request, metadata: { replaced: true } };
    const replacementResponse = { ...response, data: "replaced" };
    const order: string[] = [];
    const plugin = withInterceptors({
      request: [
        () => {
          order.push("request:first");
          return replacement;
        },
        (current) => {
          expect(current).toBe(replacement);
          order.push("request:second");
        },
      ],
      response: [
        () => {
          order.push("response:first");
          return replacementResponse;
        },
        (current) => {
          expect(current).toBe(replacementResponse);
          order.push("response:second");
        },
      ],
    });
    const context = pluginContext();
    plugin.setup?.(context);
    expect(plugin.onRequest?.(request, context, requestContext)).toBe(replacement);
    expect(plugin.onResponse?.(response, replacement, context, requestContext)).toBe(
      replacementResponse,
    );
    expect(order).toEqual(["request:first", "request:second", "response:first", "response:second"]);
  });

  it("returns undefined with no registered callbacks or after clear", () => {
    const plugin = withInterceptors();
    expect(plugin.onRequest?.(request)).toBeUndefined();
    expect(plugin.onResponse?.(response)).toBeUndefined();
    const context = pluginContext();
    plugin.setup?.(context);
    context.interceptors?.addRequest((current) => current);
    context.interceptors?.addResponse((current) => current);
    context.interceptors?.clear();
    expect(plugin.onRequest?.(request, context)).toBeUndefined();
    expect(plugin.onResponse?.(response, request, context)).toBeUndefined();
  });

  it.each([false, true])(
    "keeps thrown callbacks as rejections (after async boundary: %s)",
    async (afterAsync) => {
      const reason = new Error("interceptor failed");
      const fail = () => {
        throw reason;
      };
      const after = vi.fn();
      const plugin = withInterceptors({
        request: afterAsync ? [async (current) => current, fail, after] : [fail, after],
        response: afterAsync ? [async (current) => current, fail, after] : [fail, after],
      });
      plugin.setup?.(pluginContext());
      let pendingRequest: unknown;
      let pendingResponse: unknown;
      expect(() => {
        pendingRequest = plugin.onRequest?.(request);
      }).not.toThrow();
      expect(() => {
        pendingResponse = plugin.onResponse?.(response);
      }).not.toThrow();
      await expect(pendingRequest).rejects.toBe(reason);
      await expect(pendingResponse).rejects.toBe(reason);
      expect(after).not.toHaveBeenCalled();
    },
  );

  it("waits for asynchronous replacements before running later callbacks", async () => {
    const replacement = { ...request, metadata: { replaced: true } };
    const replacementResponse = { ...response, data: "async" };
    const laterRequest = vi.fn((current: SendRequest) => {
      expect(current).toBe(replacement);
    });
    const laterResponse = vi.fn((current: UniversalResponse) => {
      expect(current).toBe(replacementResponse);
    });
    const plugin = withInterceptors({
      request: [async () => replacement, laterRequest],
      response: [async () => replacementResponse, laterResponse],
    });
    plugin.setup?.(pluginContext());
    const pendingRequest = plugin.onRequest?.(request);
    const pendingResponse = plugin.onResponse?.(response);
    expect(laterRequest).not.toHaveBeenCalled();
    expect(laterResponse).not.toHaveBeenCalled();
    await expect(pendingRequest).resolves.toBe(replacement);
    await expect(pendingResponse).resolves.toBe(replacementResponse);
    expect(laterRequest).toHaveBeenCalledOnce();
    expect(laterResponse).toHaveBeenCalledOnce();
  });
  it("honors activation defaults and explicit overrides", () => {
    expect(withInterceptors().enabled?.({})).toBe(false);
    expect(withInterceptors().enabled?.({ interceptors: {} })).toBe(true);
    expect(withInterceptors({}).enabled?.({})).toBe(true);
    expect(withInterceptors({ enabled: false }).enabled?.({ interceptors: {} })).toBe(false);
    expect(
      withInterceptors({ enabled: true }).enabled?.({
        interceptors: { enabled: false },
      }),
    ).toBe(false);
    expect(
      withInterceptors({ enabled: false }).enabled?.({
        interceptors: { enabled: true },
      }),
    ).toBe(true);
  });

  it("isolates managers when a plugin instance is shared between clients", async () => {
    const plugin = withInterceptors();
    const firstRequest = vi.fn((current: SendRequest) => current);
    const firstResponse = vi.fn((current: UniversalResponse) => current);
    const secondRequest = vi.fn((current: SendRequest) => current);
    const secondResponse = vi.fn((current: UniversalResponse) => current);
    const first = pluginContext({
      interceptors: {
        request: firstRequest,
        response: firstResponse,
      },
    });
    const second = pluginContext({
      interceptors: {
        request: secondRequest,
        response: secondResponse,
      },
    });
    plugin.setup?.(first);
    plugin.setup?.(second);

    expect(first.interceptors).not.toBe(second.interceptors);
    await plugin.onRequest?.(request, first, requestContext);
    await plugin.onResponse?.(response, request, first, requestContext);
    expect(firstRequest).toHaveBeenCalledExactlyOnceWith(request, first, requestContext);
    expect(firstResponse).toHaveBeenCalledExactlyOnceWith(response, request, first, requestContext);
    expect(secondRequest).not.toHaveBeenCalled();
    expect(secondResponse).not.toHaveBeenCalled();

    first.interceptors?.clear();
    await plugin.onRequest?.(request, second, requestContext);
    await plugin.onResponse?.(response, request, second, requestContext);
    expect(secondRequest).toHaveBeenCalledExactlyOnceWith(request, second, requestContext);
    expect(secondResponse).toHaveBeenCalledExactlyOnceWith(
      response,
      request,
      second,
      requestContext,
    );
  });

  it("uses the setup manager when lifecycle context is omitted", async () => {
    const onRequest = vi.fn((current: SendRequest) => current);
    const onResponse = vi.fn((current: UniversalResponse) => current);
    const plugin = withInterceptors({ request: onRequest, response: onResponse });
    plugin.setup?.(pluginContext());
    await plugin.onRequest?.(request);
    await plugin.onResponse?.(response);
    expect(onRequest).toHaveBeenCalledExactlyOnceWith(request, undefined, undefined);
    expect(onResponse).toHaveBeenCalledExactlyOnceWith(response, undefined, undefined, undefined);
  });
  it("registers factory callbacks and forwards lifecycle contexts", async () => {
    const onRequest = vi.fn((current: SendRequest) => current);
    const onResponse = vi.fn((current: UniversalResponse) => current);
    const plugin = withInterceptors({ request: onRequest, response: onResponse });
    const context = pluginContext();

    expect(plugin.enabled?.({})).toBe(true);
    plugin.setup?.(context);
    await plugin.onRequest?.(request, context, requestContext);
    await plugin.onResponse?.(response, request, context, requestContext);

    expect(onRequest).toHaveBeenCalledWith(request, context, requestContext);
    expect(onResponse).toHaveBeenCalledWith(response, request, context, requestContext);
    expect(context.interceptors).toBeInstanceOf(InterceptorManager);
  });

  it("registers callbacks from client options and honors explicit disable", async () => {
    const configured = vi.fn((current: SendRequest) => current);
    const config = { interceptors: { request: [configured] } };
    const context = pluginContext(config);
    const plugin = withInterceptors();

    expect(plugin.enabled?.(config)).toBe(true);
    expect(plugin.enabled?.({ interceptors: { enabled: false } })).toBe(false);
    plugin.setup?.(context);
    await plugin.onRequest?.(request, context, requestContext);
    expect(configured).toHaveBeenCalledOnce();
  });
});
