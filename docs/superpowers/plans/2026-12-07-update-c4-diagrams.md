# C4 Diagrams Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Обновить C4-диаграммы до целевого состояния из ТЗ: webhook-бот с командами `/start`, `/convert`, `/weather` и интеграциями Frankfurter и WeatherAPI.

**Architecture:** Система остаётся одним Node.js-контейнером с Hono и трёхслойной структурой `presentation → application → adapters`. Telegram доставляет обновления через защищённый webhook; прикладные сценарии используют отдельные адаптеры Telegram, Frankfurter и WeatherAPI.

**Tech Stack:** PlantUML, C4-PlantUML, Node.js 20+, Hono.

**Spec:** `docs/specs/01-currency-exchange.md`, `docs/specs/02-weather.md`, `AGENTS.md`

## Global Constraints

- Сохранять webhook как входящий канал.
- Не добавлять Clean Architecture, порты, интерфейсы, entities или dependency inversion.
- Показывать зависимости только сверху вниз: `presentation → application → adapters`.
- Отражать целевое состояние ТЗ, а не текущую реализацию echo-ответа.

## Review Focus

- На всех уровнях должны присутствовать обе внешние интеграции: Frankfurter и WeatherAPI.
- Telegram должен доставлять сообщения только через webhook, без long polling/getUpdates.
- Component-диаграмма должна сохранять прямые импорты между тремя слоями.
- Секрет webhook должен быть показан как проверяемый presentation-слоем.
- WeatherAPI key должен быть обозначен как секрет окружения, без значения.

---

### Task 1: Обновить четыре уровня C4

**Files:**
- Modify: `docs/c4/01-context.puml`
- Modify: `docs/c4/02-container.puml`
- Modify: `docs/c4/03-component.puml`
- Modify: `docs/c4/04-deployment.puml`

**Interfaces:**
- Consumes: требования из двух ТЗ и правила архитектуры из `AGENTS.md`.
- Produces: согласованный комплект C4-диаграмм целевого webhook-бота.

- [x] **Step 1: Обновить System Context**

Добавить Frankfurter и WeatherAPI, заменить описание echo-бота целевыми пользовательскими возможностями.

- [x] **Step 2: Обновить Container diagram**

Показать исходящие HTTPS-вызовы единственного backend-контейнера к Telegram, Frankfurter и WeatherAPI.

- [x] **Step 3: Обновить Component diagram**

Показать маршрутизацию webhook, четыре прикладных сценария и три адаптера с прямыми зависимостями между слоями.

- [x] **Step 4: Обновить Deployment diagram**

Добавить облачные узлы Frankfurter и WeatherAPI и исходящие соединения локального Node.js-процесса.

- [x] **Step 5: Проверить комплект**

Запустить доступную локальную проверку PlantUML; если рендерер отсутствует, проверить структуру, идентификаторы и отсутствие терминов long polling/getUpdates текстовым поиском.

