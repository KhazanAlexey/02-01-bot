# AGENTS.md

> Единственный источник инструкций для агентов в этом проекте. `CLAUDE.md` только импортирует этот файл (`@AGENTS.md`) — все правки вносить сюда, а не в `CLAUDE.md`.

Telegram-бот на Node.js (ES-модули `.mjs`). Получает апдейты через webhook, приветствует пользователя, конвертирует валюты, показывает текущую погоду и подсказывает доступные команды.

Установка зависимостей: `pnpm install`. Запуск: `pnpm start`. Секреты хранятся в локальном `.env`, который не коммитится; список переменных находится в `.env.example`.

## Скиллы

Скиллы для этого проекта лежат уровнем выше, вне репозитория: `../skills-and-agents/skills/<имя-скилла>/SKILL.md` (например, `in-arch-c4-diagrams`, `in-arch-dynamic-diagrams`). Они не установлены в агенте, поэтому если пользователь просит применить скилл по имени — читать `SKILL.md` оттуда и следовать ему.

## Архитектура: трёхслойная (упрощённая)

Это осознанно **трёхслойная архитектура, а не чистая**. Не «улучшать» её до Clean Architecture.

```
src/index.mjs                                  — точка входа: запуск HTTP-сервера и регистрация вебхука
src/config.mjs                                 — обязательные переменные окружения
src/presentation/http-app.mjs                  — Presentation (приложение Hono, монтирует роутеры)
src/presentation/telegram-webhook-router.mjs   — Presentation (Hono-роутер вебхука Telegram)
src/presentation/*-presenter.mjs               — Presentation: presenter'ы, тексты ответов сценариев
src/application/*-use-case.mjs                 — Application: сценарии команд и ответа по умолчанию
src/adapters/telegram-api-client.mjs           — Adapter Telegram Bot API
src/adapters/frankfurter-api-client.mjs        — Adapter Frankfurter API
src/adapters/weather-api-client.mjs             — Adapter WeatherAPI
```

### Слои

| Слой | Папка | Ответственность | Пример |
|---|---|---|---|
| Presentation | `presentation/` | Принимает вход (webhook), фильтрует лишнее, разбирает текст команды в простые данные для use case, вызывает его. Содержит presenter'ы: объекты, превращающие результат в текст ответа | `telegramWebhookRouter`, `convertCurrencyPresenter` |
| Application | `application/` | Use case: решает, что происходит и кто получит какое сообщение; формулировку отдаёт presenter'у, отправляет через адаптер | `convertCurrencyUseCase` |
| Adapters | `adapters/` | I/O с внешними системами | `telegramApiClient` |

Чего в слоях быть не должно:

- `application/` — текстов ответов, `fetch`, HTTP-маршрутизации, `console`.
- `adapters/` — бизнес-правил и решений «что ответить». Методы принимают и возвращают простые значения (формат внешнего API наружу не отдают) и бросают `Error` при сбое.

### Направление зависимостей

`presentation → application → adapters` — только сверху вниз, через прямые `import`.

- `application/` не импортирует из `presentation/`, кроме одного **временного исключения**: use case импортирует свой presenter. Это промежуточный шаг: presenter'ы станут портами (интерфейсами), реализованными в инфраструктурном слое, и исключение исчезнет. Пока этого не произошло, presenter не должен содержать I/O и бизнес-решений, чтобы переход был механическим.
- `adapters/` не импортирует ни `presentation/`, ни `application/`.

### Presenter'ы

- Имя — `<scenario>Presenter` в `presentation/`, по одному на use case: `convertCurrencyUseCase` → `convertCurrencyPresenter`.
- Методы названы по бизнес-результату (`converted`, `unknownCurrency`, `ratesUnavailable`), принимают простые данные и только возвращают строки.
- Никаких запросов, `await`, решений «кому/когда отвечать».

### Planned evolution

Компромиссы, на которые идём сейчас осознанно:

- **Use case знает про Telegram:** получает `chatId` и импортирует `telegramApiClient`, поэтому его нельзя вызвать из REST без Telegram.
- **Исключение `application → presentation`** для presenter'ов.
- **План:** порты в `application/`, реализации в инфраструктуре, `chatId` превращается в нейтральный `recipientId`.

Привязку к мессенджеру принимаем как компромисс осознанно: суть приложения — взаимодействие через мессенджеры, и один use case может отправить сообщения нескольким получателям. Не воспринимать Telegram как один из взаимозаменяемых presentation-каналов. При инверсии зависимостей этот вопрос вернётся. Все решения в архитектуре — компромиссы.

## Правила кода

- **Объекты, а не классы.** Каждый модуль экспортирует один объект-литерал (`export const convertCurrencyUseCase = {...}`). Никаких `class`, фабрик `createX()` и конструкторов.
- **Без dependency inversion (пока).** Никаких портов, интерфейсов, `@typedef`-контрактов, внедрения зависимостей через параметры и composition root. Слои импортируют друг друга напрямую. Переход описан в «Planned evolution» — не начинать его без явной просьбы.
- **Без выделенных entities.** Данные передаются простыми аргументами (`chatId, text`) или plain-объектами. Отдельный слой domain/entities не создавать, пока об этом явно не попросят.
- **Состояние и вспомогательные методы** хранятся в полях самого объекта (`baseUrl`, `formatHint`, `isValid`, `formatNumber`) и доступны через `this`. Модульные `const`-хелперы вне объекта допустимы только для мелочей внутри адаптера.
- **Один объект — один файл.** Имена файлов — в kebab-case, экспортируемый объект — в camelCase с тем же именем: `convert-currency-use-case.mjs` → `convertCurrencyUseCase`, `convert-currency-presenter.mjs` → `convertCurrencyPresenter`.
- **Именование по слою:** `...UseCase` в `src/application/`, `...Client` (или иной адаптерный суффикс) в `src/adapters/`, `...Router` / `...Server` / `...Handler` / `...Presenter` в `src/presentation/` (правила для presenter'ов — выше).
- В начале файла — однострочный комментарий с названием слоя и его ролью.
- Комментарии на русском, идентификаторы на английском.
- Строгое сравнение `===` / `!==`, опциональные колбэки через `?.()`.

## Как развивать проект

- **Новая команда / сценарий** (например, `/start`): use case `src/application/start-greeting-use-case.mjs` с `execute({chatId, ...})` и его presenter `src/presentation/start-greeting-presenter.mjs` — все тексты ответов только там; разбор аргументов и маршрутизацию добавить в `src/presentation/telegram-webhook-router.mjs`. Тесты use case проверяют итоговый текст через мок `telegramApiClient.sendMessage`.
- **Новый метод Telegram API**: добавить метод в `src/adapters/telegram-api-client.mjs` и использовать общий `unwrap`.
- **Новая внешняя система** (БД, другое API): новый объект в `src/adapters/`, вызывается из `src/application/`. Адаптер переводит ответ внешнего API в плоский plain-объект (как `weatherApiClient`) и сигнализирует ожидаемые ошибки через `error.code` (`UNKNOWN_CURRENCY`, `CITY_NOT_FOUND`); use case по коду выбирает метод presenter'а.
- **Новый способ получать апдейты Telegram** (например, polling вместо webhook): новый объект в `src/presentation/`, переиспользующий те же use case'ы. Другой мессенджер или REST — не «ещё один канал»: см. «Planned evolution».
- Use case'ы с внешними запросами presentation запускает **без `await`** с `.catch(error => console.error(error.message))`, чтобы немедленно подтвердить webhook и не получить unhandled rejection.
