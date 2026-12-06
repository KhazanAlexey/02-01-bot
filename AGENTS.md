# AGENTS.md

> Единственный источник инструкций для агентов в этом проекте. `CLAUDE.md` только импортирует этот файл (`@AGENTS.md`) — все правки вносить сюда, а не в `CLAUDE.md`.

Telegram echo-бот на Node.js (ES-модули `.mjs`, без зависимостей). Получает апдейты через long polling `getUpdates` и отвечает на текстовые сообщения.

Установка зависимостей: `pnpm install`. Запуск: `pnpm start`. Секреты хранятся в локальном `.env`, который не коммитится; список переменных находится в `.env.example`.

## Архитектура: трёхслойная (упрощённая)

Это осознанно **трёхслойная архитектура, а не чистая**. Не «улучшать» её до Clean Architecture.

```
src/index.mjs                                  — точка входа: запуск HTTP-сервера и регистрация вебхука
src/config.mjs                                 — обязательные переменные окружения
src/presentation/http-app.mjs                  — Presentation (приложение Hono, монтирует роутеры)
src/presentation/telegram-webhook-router.mjs   — Presentation (Hono-роутер вебхука Telegram)
src/application/echo-message-use-case.mjs      — Application
src/adapters/telegram-api-client.mjs           — Adapter
```

### Слои

| Папка | Ответственность | Что здесь НЕ должно быть |
|---|---|---|
| `src/presentation/` | Входящий канал: polling, таймеры, разбор сырых Telegram Update, фильтрация (например, сообщения без текста), логирование, перехват ошибок. Вызывает use case с простыми аргументами (`chatId, text`) | Бизнес-логики (формирования ответа) |
| `src/application/` | Сценарии бота: что делать с сообщением, текст ответа, бизнес-задержки (например, ответ через `replyDelayMs` — через `node:timers/promises`). Один use case — один объект с методом `execute(...)` | Формата Telegram API, `fetch`, polling-таймеров (`setInterval`), `console` |
| `src/adapters/` | Доступ к внешним системам (HTTP к Telegram Bot API). Методы принимают и возвращают простые значения, разворачивают ответ и бросают `Error` при `ok: false` | Бизнес-правил и решений «что ответить» |

### Направление зависимостей

`presentation → application → adapters` — только сверху вниз, через прямые `import`.

- `application` и `adapters` никогда не импортируют `presentation`.
- `adapters` не импортирует `application`.
- **Допустимое исключение:** `presentation` напрямую вызывает `telegramApiClient.getUpdates()` — получение апдейтов считается транспортом входящего канала, а не бизнес-сценарием. Не заворачивать это в прокси-use-case.

## Правила кода

- **Объекты, а не классы.** Каждый модуль экспортирует один объект-литерал (`export const echoMessageUseCase = {...}`). Никаких `class`, фабрик `createX()` и конструкторов.
- **Без dependency inversion.** Никаких портов, интерфейсов, `@typedef`-контрактов, внедрения зависимостей через параметры и composition root. Слои импортируют друг друга напрямую.
- **Без выделенных entities.** Данные передаются простыми аргументами (`chatId, text`) или plain-объектами. Отдельный слой domain/entities не создавать, пока об этом явно не попросят.
- **Состояние** хранится в полях самого объекта (`offset`, `isPolling`) и доступно через `this`.
- **Один объект — один файл.** Имена файлов — в kebab-case, экспортируемый объект — в camelCase с тем же именем: `echo-message-use-case.mjs` → `echoMessageUseCase`.
- **Именование по слою:** `...UseCase` в `src/application/`, `...Client` (или иной адаптерный суффикс) в `src/adapters/`, `...Router` / `...Server` / `...Handler` в `src/presentation/`.
- В начале файла — однострочный комментарий с названием слоя и его ролью.
- Комментарии на русском, идентификаторы на английском.
- Строгое сравнение `===` / `!==`, опциональные колбэки через `?.()`.

## Как развивать проект

- **Новая команда / сценарий** (например, `/start`): новый объект `src/application/start-command-use-case.mjs` с `execute(...)`; маршрутизацию по типу апдейта добавить в `src/presentation/telegram-webhook-router.mjs`.
- **Новый метод Telegram API**: добавить метод в `src/adapters/telegram-api-client.mjs` и использовать общий `unwrap`.
- **Новая внешняя система** (БД, другое API): новый объект в `src/adapters/`, вызывается из `src/application/`.
- **Новый входящий канал** (например, webhook вместо polling): новый объект в `src/presentation/`, переиспользующий те же use case'ы.
- Сохранять поведение polling: интервал 1000 мс, флаг `isPolling` против 409 Conflict, `offset = update_id + 1` сдвигается **до** обработки апдейта.
- Use case'ы, которые выполняются долго (задержки, ожидания), presentation запускает **без `await`** с `.catch(error => console.error(error.message))` — чтобы не блокировать polling и не получить unhandled rejection. Сейчас так вызывается `echoMessageUseCase` (ответ через 5 с).
