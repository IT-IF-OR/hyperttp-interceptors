# Changelog

## [3.0.4] - 2026-12-03

### Changed

- Return synchronous interceptor replacements directly; return a promise only when a registered interceptor is asynchronous.
- Update `@hyperttp/types` to `^0.5.8` and development tooling dependencies.

### Fixed

- Convert synchronous interceptor callback exceptions into rejected promises, matching asynchronous hook errors.

### Tests

- Add coverage for synchronous replacement values, callback order, cleared managers, rejected errors, and asynchronous replacement chaining.

### Tooling

- Add explicit Node.js, Bun, Deno, and headless Chromium test commands plus a sequential four-runtime matrix; preserve the existing `test` command.
- Merge the base test configuration into a separate Playwright browser configuration, align the browser provider with Vitest 5.1.2, and document setup and commands in English and Russian.
- Add root-level `tsconfig.test.json` and include source and test typechecking in the `typecheck` command.
- Add GitHub Actions quality/build checks and Node.js, Bun, Deno, and Chromium runtime jobs; create a missing `v<version>` tag only after all required jobs succeed on a push to `main`, without replacing existing tags.

## [3.0.0] - 2026-11-03

- Require `@hyperttp/types@^0.5.0` and validate against the registry declarations.

## [2.0.1] - 2026-11-02

### Fixed

- Enable interceptors configured through client options without requiring explicit `enabled: true`.
- Use each client's interceptor manager when a plugin instance is shared between clients.

### Changed

- Updated the `@hyperttp/types` peer dependency to `^0.4.2`.

## [2.0.0] - 2026-08-22

### Changed

- **Breaking:** Migrated the interceptors plugin to the Core v2 universal request/response envelope.
- **Breaking:** Updated the `@hyperttp/types` peer dependency to `^0.3.0`.
- Interceptor hooks now operate on protocol-neutral `SendRequest`, `UniversalResponse`, and `RequestContext` values.
- Request and response data now follow the Core v2 `input`, `metadata`, and `data` envelope fields.
