# Bot Commands Design

## Intent

Replace the delayed echo behavior with the `/start`, `/convert`, and `/weather` commands plus the default help response described in `docs/specs` and `docs/use-cases/user`.

## Goals

- Route Telegram messages case-insensitively, including `@bot` command suffixes and irregular whitespace.
- Keep one object per file and the existing `presentation -> application -> adapters` dependency direction.
- Distinguish invalid input, unknown currencies/cities, and unavailable external services.
- Acknowledge valid Telegram webhook requests immediately and handle command failures without unhandled rejections.
- Keep secrets outside the repository and require `WEATHER_API_KEY` through configuration.

## Non-goals and constraints

- Do not add a domain layer, dependency inversion, factories, classes, or a generic command registry.
- Do not persist data or add dependencies.
- Use the latest weather spec for the current `/start` and default-help copy. Use the C4 diagrams for component boundaries.

## Approaches

1. **Dedicated objects matching the C4 component diagram (selected).** Add four use-case objects and two API-client objects, then route commands in the webhook router. This directly follows the documented architecture and keeps scenarios independently extensible.
2. **Generic command registry.** Reduces routing branches but introduces an abstraction absent from the specification and conflicts with the project's deliberately simple architecture.
3. **Single command use case.** Uses fewer files but couples unrelated scenarios and violates the documented one-scenario-per-object direction.

## Design

The webhook router normalizes only routing concerns: it extracts the first token, removes an optional Telegram bot suffix, and passes simple arguments to the chosen use case. Each use case owns validation and user-facing response formatting. External adapters unwrap provider-specific responses and throw typed errors that let use cases distinguish unknown user input from provider failure. All use cases send responses through `telegramApiClient`.

Tests exercise observable responses and HTTP boundary contracts. Provider calls are replaced only at the `fetch` boundary; Telegram sending is observed through a test-controlled `fetch` implementation.
