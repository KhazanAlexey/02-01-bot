import assert from "node:assert/strict";
import test from "node:test";

process.env.TELEGRAM_TOKEN = "test-telegram-token";
process.env.WEBHOOK_SECRET = "test-webhook-secret";
process.env.PUBLIC_URL = "https://example.test";
process.env.WEATHER_API_KEY = "test-weather-api-key";

const {startGreetingUseCase} = await import("../src/application/start-greeting-use-case.mjs");
const {convertCurrencyUseCase} = await import("../src/application/convert-currency-use-case.mjs");
const {getWeatherUseCase} = await import("../src/application/get-weather-use-case.mjs");
const {jokeUseCase} = await import("../src/application/joke-use-case.mjs");
const {dogUseCase} = await import("../src/application/dog-use-case.mjs");
const {unrecognizedMessageUseCase} = await import("../src/application/unrecognized-message-use-case.mjs");
const {httpApp} = await import("../src/presentation/http-app.mjs");

const useCases = {
    start: startGreetingUseCase,
    convert: convertCurrencyUseCase,
    weather: getWeatherUseCase,
    joke: jokeUseCase,
    dog: dogUseCase,
    unrecognized: unrecognizedMessageUseCase,
};
const originalExecuteMethods = Object.fromEntries(
    Object.entries(useCases).map(([name, useCase]) => [name, useCase.execute]),
);

let calls;

const postUpdate = (update, secret = "test-webhook-secret") => httpApp.request(
    "/telegram/webhook",
    {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Telegram-Bot-Api-Secret-Token": secret,
        },
        body: JSON.stringify(update),
    },
);

test.beforeEach(() => {
    calls = [];

    for (const [name, useCase] of Object.entries(useCases)) {
        useCase.execute = async (input) => {
            calls.push({name, input});
        };
    }
});

test.afterEach(() => {
    for (const [name, useCase] of Object.entries(useCases)) {
        useCase.execute = originalExecuteMethods[name];
    }
});

test("rejects a webhook with the wrong secret without dispatching", async () => {
    const response = await postUpdate({message: {chat: {id: 1}, text: "/start"}}, "wrong");

    assert.equal(response.status, 401);
    assert.deepEqual(calls, []);
});

test("routes start case-insensitively with a bot suffix and profile name", async () => {
    const response = await postUpdate({
        message: {
            chat: {id: 1},
            from: {first_name: "Аня"},
            text: "  /START@MyBot  ",
        },
    });

    assert.equal(response.status, 200);
    assert.deepEqual(calls, [{name: "start", input: {chatId: 1, firstName: "Аня"}}]);
});

test("parses convert arguments before routing to application", async () => {
    await postUpdate({
        message: {chat: {id: 2}, text: "  /Convert@MyBot   12,5   eur   RUB  "},
    });

    assert.deepEqual(calls, [{
        name: "convert",
        input: {chatId: 2, amount: 12.5, from: "eur", to: "RUB"},
    }]);
});

test("marks a transport-invalid convert amount as missing", async () => {
    await postUpdate({
        message: {chat: {id: 2}, text: "/convert 1e3 USD EUR"},
    });

    assert.deepEqual(calls, [{
        name: "convert",
        input: {chatId: 2, amount: undefined, from: "USD", to: "EUR"},
    }]);
});

test("routes weather and keeps every word in the city name", async () => {
    await postUpdate({
        message: {chat: {id: 3}, text: "/Weather@MyBot New   York"},
    });

    assert.deepEqual(calls, [{
        name: "weather",
        input: {chatId: 3, city: "New York"},
    }]);
});

test("routes /dog without arguments", async () => {
    await postUpdate({message: {chat: {id: 4}, text: "/DOG@MyBot"}});

    assert.deepEqual(calls, [{name: "dog", input: {chatId: 4}}]);
});

test("routes /joke without a category", async () => {
    await postUpdate({message: {chat: {id: 4}, text: "/Joke@MyBot"}});

    assert.deepEqual(calls, [{name: "joke", input: {chatId: 4, category: undefined}}]);
});

test("routes /joke with a category", async () => {
    await postUpdate({message: {chat: {id: 4}, text: "/joke   Programming"}});

    assert.deepEqual(calls, [{name: "joke", input: {chatId: 4, category: "Programming"}}]);
});

test("routes ordinary text, unknown commands, and non-text messages to help", async (t) => {
    for (const message of [
        {chat: {id: 4}, text: "привет"},
        {chat: {id: 4}, text: "/foo"},
        {chat: {id: 4}, sticker: {file_id: "sticker"}},
    ]) {
        await t.test(JSON.stringify(message), async () => {
            calls = [];

            await postUpdate({message});

            assert.deepEqual(calls, [{name: "unrecognized", input: {chatId: 4}}]);
        });
    }
});

test("ignores updates without a new message", async () => {
    const response = await postUpdate({edited_message: {chat: {id: 5}, text: "/start"}});

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {});
    assert.deepEqual(calls, []);
});

test("acknowledges immediately and catches an asynchronous use-case failure", async () => {
    let rejectExecution;
    const execution = new Promise((resolve, reject) => {
        rejectExecution = reject;
    });
    startGreetingUseCase.execute = () => execution;
    const originalConsoleError = console.error;
    const loggedErrors = [];
    console.error = (message) => loggedErrors.push(message);

    try {
        const response = await Promise.race([
            postUpdate({message: {chat: {id: 6}, text: "/start"}}),
            new Promise((resolve) => setTimeout(() => resolve("timeout"), 50)),
        ]);

        assert.notEqual(response, "timeout");
        assert.equal(response.status, 200);

        rejectExecution(new Error("send failed"));
        await new Promise((resolve) => setImmediate(resolve));
        assert.deepEqual(loggedErrors, ["send failed"]);
    } finally {
        console.error = originalConsoleError;
    }
});
