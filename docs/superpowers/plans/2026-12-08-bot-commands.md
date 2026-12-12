# Bot Commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the echo bot with the documented start, currency conversion, weather, and default-help behavior.

**Architecture:** Keep the existing three layers with direct imports. Presentation parses Telegram updates and dispatches; application objects validate and format; adapter objects call Telegram, Frankfurter, and WeatherAPI.

**Tech Stack:** Node.js 20+ ES modules, Hono, `node:test`, built-in `fetch`.

**Spec:** `docs/superpowers/specs/2026-12-08-bot-commands-design.md`, with binding product requirements in `docs/specs/01-currency-exchange.md` and `docs/specs/02-weather.md`.

## Global Constraints

- One exported object literal per production module; no classes, factories, ports, entities, or dependency injection.
- Dependency direction remains `presentation -> application -> adapters`.
- Comments are Russian; identifiers are English; use strict equality and optional chaining.
- User-facing responses are Russian and match the latest weather specification.
- No new runtime dependencies.

## Review Focus

- Telegram updates without `message` must receive HTTP 200 without sending a message.
- Commands tolerate casing, leading/trailing/repeated whitespace, and `@bot` suffixes.
- Malformed amounts and currency codes never reach Frankfurter.
- Provider error payloads never leak API keys or internal details to users.
- A Telegram send failure does not turn a valid webhook acknowledgement into a retry-triggering HTTP error.

---

### Task 1: External API adapters and configuration

**Files:**
- Modify: `.env.example`, `src/config.mjs`, `test/environment.test.mjs`
- Create: `src/adapters/frankfurter-api-client.mjs`, `src/adapters/weather-api-client.mjs`
- Create: `test/external-api-clients.test.mjs`

**Interfaces:**
- Produces: `frankfurterApiClient.getRate(from, to) -> {date, base, quote, rate}` and `weatherApiClient.getCurrentWeather(city) -> {location, current}`.
- Produces: errors with `code === "UNKNOWN_CURRENCY"` or `code === "CITY_NOT_FOUND"` for recognized provider validation responses.

- [x] Write adapter/config tests for success, known validation errors, provider failures, URL encoding, and required `WEATHER_API_KEY`.
- [x] Run the focused tests and verify they fail because the adapters/config field do not exist.
- [x] Implement the minimal adapter objects and configuration field.
- [x] Run the focused tests and the full suite.

### Task 2: Application use cases

**Files:**
- Delete: `src/application/echo-message-use-case.mjs`
- Create: `src/application/start-command-use-case.mjs`
- Create: `src/application/convert-currency-use-case.mjs`
- Create: `src/application/weather-command-use-case.mjs`
- Create: `src/application/unrecognized-message-use-case.mjs`
- Create: `test/application-use-cases.test.mjs`

**Interfaces:**
- Consumes: the adapter methods from Task 1 and `telegramApiClient.sendMessage(chatId, text)`.
- Produces: `execute({chatId, ...scenarioArguments})` on each use-case object.

- [x] Write behavior tests for every success and failure branch in the product specs, including same-currency conversion and number formatting.
- [x] Run the focused tests and verify they fail because the use cases do not exist.
- [x] Implement minimal use-case objects and remove the echo use case.
- [x] Run the focused tests and the full suite.

### Task 3: Telegram command routing

**Files:**
- Modify: `src/presentation/telegram-webhook-router.mjs`
- Create: `test/telegram-webhook-router.test.mjs`

**Interfaces:**
- Consumes: all four Task 2 `execute` methods.
- Produces: authenticated `POST /telegram/webhook` routing with immediate `{}` HTTP 200 acknowledgement.

- [x] Write integration tests for secret rejection, all commands, suffix/case/whitespace normalization, non-text fallback, missing-message ignore, and immediate acknowledgement on asynchronous failure.
- [x] Run the focused tests and verify the current echo router fails them.
- [x] Implement minimal routing and detached error handling.
- [x] Run the focused tests and the full suite.

### Task 4: Final verification

**Files:**
- Review all modified files and docs against every acceptance criterion.

**Interfaces:**
- Consumes: Tasks 1-3.
- Produces: a verified implementation with no undocumented behavior gaps.

- [x] Run `pnpm test` and inspect the complete result.
- [x] Run syntax checks for all production and test `.mjs` files.
- [x] Review the working diff for architecture, secrets, exact copy, and uncovered boundary cases.
