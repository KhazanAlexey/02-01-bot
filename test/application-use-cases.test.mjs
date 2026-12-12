import assert from "node:assert/strict";
import test from "node:test";

process.env.TELEGRAM_TOKEN = "test-telegram-token";
process.env.WEBHOOK_SECRET = "test-webhook-secret";
process.env.WEBHOOK_URL = "https://example.test";
process.env.WEATHER_API_KEY = "test-weather-api-key";

const {telegramApiClient} = await import("../src/adapters/telegram-api-client.mjs");
const {frankfurterApiClient} = await import("../src/adapters/frankfurter-api-client.mjs");
const {weatherApiClient} = await import("../src/adapters/weather-api-client.mjs");
const {startGreetingUseCase} = await import("../src/application/start-greeting-use-case.mjs");
const {convertCurrencyUseCase} = await import("../src/application/convert-currency-use-case.mjs");
const {getWeatherUseCase} = await import("../src/application/get-weather-use-case.mjs");
const {unrecognizedMessageUseCase} = await import("../src/application/unrecognized-message-use-case.mjs");

const originalSendMessage = telegramApiClient.sendMessage;
const originalGetRate = frankfurterApiClient.getRate;
const originalGetCurrentWeather = weatherApiClient.getCurrentWeather;

let sentMessages;

test.beforeEach(() => {
    sentMessages = [];
    telegramApiClient.sendMessage = async (chatId, text) => {
        sentMessages.push({chatId, text});
    };
});

test.afterEach(() => {
    telegramApiClient.sendMessage = originalSendMessage;
    frankfurterApiClient.getRate = originalGetRate;
    weatherApiClient.getCurrentWeather = originalGetCurrentWeather;
});

test("start greets a named user and shows both commands", async () => {
    await startGreetingUseCase.execute({chatId: 7, firstName: "Аня"});

    assert.deepEqual(sentMessages, [{
        chatId: 7,
        text: "👋 Привет, Аня! Я умею конвертировать валюты и показывать погоду.\n"
            + "Попробуй, например:\n"
            + "/convert 100 USD EUR\n"
            + "/weather Минск",
    }]);
});

test("start omits the name cleanly when Telegram has none", async () => {
    await startGreetingUseCase.execute({chatId: 7});

    assert.equal(
        sentMessages[0].text,
        "👋 Привет! Я умею конвертировать валюты и показывать погоду.\n"
            + "Попробуй, например:\n"
            + "/convert 100 USD EUR\n"
            + "/weather Минск",
    );
});

test("default response lists convert and weather but not start", async () => {
    await unrecognizedMessageUseCase.execute({chatId: 9});

    assert.equal(
        sentMessages[0].text,
        "Рад буду помочь, выбери команду:\n"
            + "/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR\n"
            + "/weather <город> — погода сейчас, например /weather Минск",
    );
    assert.doesNotMatch(sentMessages[0].text, /\/start/);
});

test("convert receives a parsed amount and normalizes currency casing", async () => {
    let rateArguments;
    frankfurterApiClient.getRate = async (from, to) => {
        rateArguments = {from, to};
        return {date: "2026-11-10", base: "EUR", quote: "RUB", rate: 91.25};
    };

    await convertCurrencyUseCase.execute({chatId: 11, amount: 12.5, from: "eur", to: "rub"});

    assert.deepEqual(rateArguments, {from: "EUR", to: "RUB"});
    assert.equal(
        sentMessages[0].text,
        "💱 12.5 EUR = 1,140.625 RUB\nКурс на 2026-11-10: 1 EUR = 91.25 RUB",
    );
});

for (const input of [
    {},
    {amount: Number.NaN, from: "USD", to: "EUR"},
    {amount: 0, from: "USD", to: "EUR"},
    {amount: -1, from: "USD", to: "EUR"},
    {amount: 100, from: "US", to: "EUR"},
]) {
    test(`convert rejects invalid input: ${JSON.stringify(input)}`, async () => {
        let rateRequested = false;
        frankfurterApiClient.getRate = async () => {
            rateRequested = true;
        };

        await convertCurrencyUseCase.execute({chatId: 11, ...input});

        assert.equal(rateRequested, false);
        assert.equal(
            sentMessages[0].text,
            "🤔 Не понял запрос.\n"
                + "Формат: /convert <сумма> <из валюты> <в валюту>\n"
                + "Например: /convert 100 USD EUR",
        );
    });
}

test("convert handles equal currencies locally with rate one", async () => {
    let rateRequested = false;
    frankfurterApiClient.getRate = async () => {
        rateRequested = true;
    };

    await convertCurrencyUseCase.execute({chatId: 11, amount: 100, from: "usd", to: "USD"});

    assert.equal(rateRequested, false);
    assert.equal(sentMessages[0].text, "💱 100 USD = 100 USD\nКурс: 1 USD = 1 USD");
});

test("convert names an unknown currency and includes the format hint", async () => {
    frankfurterApiClient.getRate = async () => {
        const error = new Error("Unknown currency");
        error.code = "UNKNOWN_CURRENCY";
        error.currency = "XXX";
        throw error;
    };

    await convertCurrencyUseCase.execute({chatId: 11, amount: 100, from: "USD", to: "XXX"});

    assert.equal(
        sentMessages[0].text,
        "❌ Не знаю такую валюту (XXX).\n"
            + "Формат: /convert <сумма> <из валюты> <в валюту>\n"
            + "Например: /convert 100 USD EUR",
    );
});

test("convert reports provider unavailability", async () => {
    frankfurterApiClient.getRate = async () => {
        throw new Error("network down");
    };

    await convertCurrencyUseCase.execute({chatId: 11, amount: 100, from: "USD", to: "EUR"});

    assert.equal(sentMessages[0].text, "⚠️ Сервис курсов сейчас недоступен, попробуй позже.");
});

test("convert does not misreport a Telegram send failure as provider unavailability", async () => {
    frankfurterApiClient.getRate = async () => ({
        date: "2026-11-10",
        base: "USD",
        quote: "EUR",
        rate: 0.9,
    });
    let sendAttempts = 0;
    telegramApiClient.sendMessage = async () => {
        sendAttempts += 1;
        throw new Error("Telegram unavailable");
    };

    await assert.rejects(
        convertCurrencyUseCase.execute({chatId: 11, amount: 100, from: "USD", to: "EUR"}),
        /Telegram unavailable/,
    );
    assert.equal(sendAttempts, 1);
});

test("weather formats every documented current-weather field", async () => {
    let requestedCity;
    weatherApiClient.getCurrentWeather = async (city) => {
        requestedCity = city;
        return {
            city: "Минск",
            country: "Belarus",
            localTime: "2026-11-11 14:30",
            description: "Пасмурно",
            temperatureC: 3,
            feelsLikeC: -0.4,
            windKph: 14.4,
            humidity: 81,
        };
    };

    await getWeatherUseCase.execute({chatId: 13, city: "Минск"});

    assert.equal(requestedCity, "Минск");
    assert.equal(
        sentMessages[0].text,
        "🌤 Минск, Belarus (2026-11-11 14:30)\n"
            + "Пасмурно, 3°C (ощущается как -0.4°C)\n"
            + "Ветер 14.4 км/ч, влажность 81%",
    );
});

test("weather asks for a missing city without calling the provider", async () => {
    let weatherRequested = false;
    weatherApiClient.getCurrentWeather = async () => {
        weatherRequested = true;
    };

    await getWeatherUseCase.execute({chatId: 13, city: ""});

    assert.equal(weatherRequested, false);
    assert.equal(
        sentMessages[0].text,
        "🤔 Не указан город.\nФормат: /weather <город>\nНапример: /weather Минск",
    );
});

test("weather names a city that was not found", async () => {
    weatherApiClient.getCurrentWeather = async () => {
        const error = new Error("City not found");
        error.code = "CITY_NOT_FOUND";
        throw error;
    };

    await getWeatherUseCase.execute({chatId: 13, city: "Nowhereville"});

    assert.equal(
        sentMessages[0].text,
        "❌ Не нашёл город «Nowhereville».\n"
            + "Формат: /weather <город>\n"
            + "Например: /weather Минск",
    );
});

test("weather reports provider unavailability", async () => {
    weatherApiClient.getCurrentWeather = async () => {
        throw new Error("invalid API key");
    };

    await getWeatherUseCase.execute({chatId: 13, city: "Минск"});

    assert.equal(sentMessages[0].text, "⚠️ Сервис погоды сейчас недоступен, попробуй позже.");
});

test("weather does not misreport a Telegram send failure as provider unavailability", async () => {
    weatherApiClient.getCurrentWeather = async () => ({
        city: "Минск",
        country: "Belarus",
        localTime: "2026-11-11 14:30",
        description: "Пасмурно",
        temperatureC: 3,
        feelsLikeC: -0.4,
        windKph: 14.4,
        humidity: 81,
    });
    let sendAttempts = 0;
    telegramApiClient.sendMessage = async () => {
        sendAttempts += 1;
        throw new Error("Telegram unavailable");
    };

    await assert.rejects(
        getWeatherUseCase.execute({chatId: 13, city: "Минск"}),
        /Telegram unavailable/,
    );
    assert.equal(sendAttempts, 1);
});
