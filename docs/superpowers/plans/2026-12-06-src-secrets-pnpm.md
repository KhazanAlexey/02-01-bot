# Source Layout, Secrets, and pnpm Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Перенести исполняемый код в `src/`, заменить импорт внешнего файла с секретами на обязательные переменные окружения и мигрировать проект с npm на pnpm.

**Architecture:** Существующая трёхслойная структура сохраняется без изменений и целиком перемещается под `src/`. Секреты читаются из `.env` через `process.env` с немедленной ошибкой при отсутствии обязательной переменной; реальные значения не попадают в репозиторий. pnpm становится единственным менеджером пакетов и владельцем lock-файла.

**Tech Stack:** Node.js 20+, ES modules (`.mjs`), Hono, pnpm 12.18.0, PlantUML.

**Spec:** Запрос пользователя в текущем диалоге; архитектурные ограничения — `AGENTS.md`.

## Global Constraints

- Сохранить упрощённую трёхслойную архитектуру `presentation → application → adapters` без dependency inversion.
- Сохранить объекты-литералы, прямые импорты и текущие имена модулей.
- Использовать только строгие сравнения `===` / `!==` и optional callbacks через `?.()`.
- Не хранить и не выводить значения токенов, секретов и ключей.
- Обязательные секреты должны приводить к понятной ошибке запуска, а не получать пустое значение по умолчанию.
- Не изменять пользовательское поведение echo-бота в рамках структурной миграции.

## Review Focus

- Запуск без `TELEGRAM_TOKEN` должен завершаться понятной ошибкой без раскрытия других переменных.
- Запуск без `WEBHOOK_SECRET` должен завершаться понятной ошибкой до регистрации webhook.
- Запуск без `WEBHOOK_URL` должен завершаться понятной ошибкой вместо формирования URL с `undefined`.
- Относительные импорты после переноса в `src/` должны разрешаться без ссылок на `token.mjs`.
- pnpm frozen install должен воспроизводиться только из `pnpm-lock.yaml`, без `package-lock.json`.

---

### Task 1: Secure environment configuration and `src/` layout

**Files:**
- Create: `.gitignore`
- Create: `.env.example`
- Move: `index.mjs` → `src/index.mjs`
- Move: `presentation/*.mjs` → `src/presentation/*.mjs`
- Move: `application/*.mjs` → `src/application/*.mjs`
- Move: `adapters/*.mjs` → `src/adapters/*.mjs`
- Delete: `index.js` (неиспользуемый placeholder `console.log`)
- Modify: `src/index.mjs`
- Modify: `src/presentation/telegram-webhook-router.mjs`
- Modify: `src/adapters/telegram-api-client.mjs`

**Interfaces:**
- Consumes: `TELEGRAM_TOKEN`, `WEBHOOK_SECRET`, `WEBHOOK_URL`, optional `PORT` from `process.env`.
- Produces: entrypoint `src/index.mjs`; unchanged layer imports under `src/`; `.env.example` containing variable names with empty values.

- [ ] **Step 1: Add ignore rules and the environment template**

Add `.env`, `.env.*`, `!.env.example`, `*.pem`, `*.key`, `credentials.json`, `service-account*.json`, `node_modules/`, `.serena/`, and IDE-local files to `.gitignore`. Add empty `TELEGRAM_TOKEN=`, `WEBHOOK_SECRET=`, `WEBHOOK_URL=`, and `PORT=3000` entries to `.env.example`.

- [ ] **Step 2: Move the runtime modules under `src/` and remove the placeholder**

Use Git-aware moves for the entrypoint and three layer directories. Remove the unused root `index.js`; keep all existing relative layer imports valid under the shared `src/` prefix.

- [ ] **Step 3: Replace `token.mjs` imports with required environment reads**

In each owning module, read the required variable from `process.env`, throw `Error("Missing required environment variable: <NAME>")` when absent, and never include the variable value in errors or logs. Keep `PORT` optional with default `3000`.

- [ ] **Step 4: Verify missing-secret failure modes and module syntax**

Run `node --check` for every `src/**/*.mjs`, then launch the entrypoint with each required variable omitted in turn. Expected: syntax passes; each missing variable fails immediately with its variable name and without secret values.

### Task 2: Migrate package management and scripts to pnpm

**Files:**
- Modify: `package.json`
- Create: `pnpm-lock.yaml`
- Delete: `package-lock.json`

**Interfaces:**
- Consumes: entrypoint `src/index.mjs` and project-local `.env` from Task 1.
- Produces: `pnpm start`, `pnpm dev`, `pnpm debug`, and `pnpm tunnel`; reproducible pnpm lockfile.

- [ ] **Step 1: Update package metadata and scripts**

Set `main` to `src/index.mjs`, add `packageManager: "pnpm@12.18.0"`, and change Node scripts to `node --env-file=.env ... src/index.mjs`. Keep dependency versions and the tunnel command unchanged.

- [ ] **Step 2: Generate the pnpm lockfile and remove the npm lockfile**

Run `pnpm import`, remove `package-lock.json`, then run `pnpm install --frozen-lockfile`. Expected: dependencies resolve from `pnpm-lock.yaml` without lockfile changes.

- [ ] **Step 3: Verify package commands without registering a real webhook**

Run syntax checks through pnpm and inspect `pnpm run` output. Do not run `pnpm start` against real credentials because it performs the external `setWebhook` mutation.

### Task 3: Update repository guidance and architecture diagrams

**Files:**
- Modify: `AGENTS.md`
- Modify: `CLAUDE.md`
- Modify: `docs/c4/03-component.puml`
- Modify: `docs/c4/03-component.svg`
- Modify: `docs/c4/04-deployment.puml`
- Modify: `docs/c4/04-deployment.svg`

**Interfaces:**
- Consumes: final `src/` paths, pnpm commands, and `.env` contract from Tasks 1–2.
- Produces: documentation that matches the executable repository state.

- [ ] **Step 1: Update development instructions and architecture paths**

Replace root source paths with `src/...`, document `pnpm start`, and state that `.env` is ignored while `.env.example` lists required names. Preserve all existing architecture constraints.

- [ ] **Step 2: Update C4 sources**

Change the component diagram entrypoint to `src/index.mjs`, replace the obsolete `token.mjs` note with environment-variable configuration, and change deployment commands from npm/`../.env` to pnpm/project-local `.env`.

- [ ] **Step 3: Re-render and verify C4 SVGs**

Run PlantUML for the two changed `.puml` files. Expected: both SVG files render successfully and contain the updated labels.

### Task 4: Final security and repository verification

**Files:**
- Verify: entire repository

**Interfaces:**
- Consumes: all previous tasks.
- Produces: evidence that source layout, secret handling, pnpm state, and documentation are consistent.

- [ ] **Step 1: Audit tracked secret artifacts**

Use `git ls-files` and filename-only secret-pattern scans. Expected: no `.env`, `token.mjs`, private key, credential file, or hardcoded secret value is tracked; `.env.example` is tracked and contains no values.

- [ ] **Step 2: Verify layout and stale references**

Confirm no runtime `.js`/`.mjs` files remain outside `src/` and no repository text references root `index.mjs`, old layer paths, `token.mjs`, npm commands, `package-lock.json`, or `../.env` except migration history in this plan.

- [ ] **Step 3: Run final checks**

Run `pnpm install --frozen-lockfile`, all `node --check` validations, and PlantUML checks. There is no production build script in `package.json`, so record that a production build is not applicable rather than silently skipping it.

- [ ] **Step 4: Review the final diff**

Inspect `git diff --stat`, `git status --short`, and the focused diff for all touched files. Ensure unrelated existing user changes under `docs/specs/` and `docs/use-cases/` remain untouched.
