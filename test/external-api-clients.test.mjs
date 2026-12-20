import assert from "node:assert/strict";
import test from "node:test";

process.env.TELEGRAM_TOKEN = "test-telegram-token";
process.env.WEBHOOK_SECRET = "test-webhook-secret";
process.env.PUBLIC_URL = "https://example.test";
process.env.WEATHER_API_KEY = "weather key";

const {frankfurterApiClient} = await import("../src/adapters/frankfurter-api-client.mjs");
const {weatherApiClient} = await import("../src/adapters/weather-api-client.mjs");
const {jokeApiClient} = await import("../src/adapters/joke-api-client.mjs");
const {dogApiClient} = await import("../src/adapters/dog-api-client.mjs");
const {telegramApiClient} = await import("../src/adapters/telegram-api-client.mjs");

const originalFetch = globalThis.fetch;

test.afterEach(() => {
    globalThis.fetch = originalFetch;
});

test("Frankfurter returns the documented rate and normalizes currency codes", async () => {
    let requestedUrl;
    globalThis.fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({
            date: "2026-11-10",
            base: "USD",
            quote: "EUR",
            rate: 0.89318,
        }), {status: 200});
    };

    const result = await frankfurterApiClient.getRate("usd", "eur");

    assert.equal(requestedUrl, "https://api.frankfurter.dev/v2/rate/usd/eur");
    assert.deepEqual(result, {
        date: "2026-11-10",
        base: "USD",
        quote: "EUR",
        rate: 0.89318,
    });
});

test("JokeAPI requests a safe joke from the category and returns a single-part joke", async () => {
    let requestedUrl;
    globalThis.fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({
            error: false,
            category: "Programming",
            type: "single",
            joke: "There are 10 kinds of people.",
            safe: true,
        }), {status: 200});
    };

    const result = await jokeApiClient.getRandomJoke("Programming");

    assert.equal(requestedUrl, "https://v2.jokeapi.dev/joke/Programming?safe-mode");
    assert.deepEqual(result, {text: "There are 10 kinds of people."});
});

test("JokeAPI returns setup and delivery of a two-part joke", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        error: false,
        type: "twopart",
        setup: "What did the cell say?",
        delivery: "Mitosis.",
    }), {status: 200});

    const result = await jokeApiClient.getRandomJoke("Any");

    assert.deepEqual(result, {text: "What did the cell say?", punchline: "Mitosis."});
});

test("JokeAPI escapes the category in the path", async () => {
    let requestedUrl;
    globalThis.fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({error: false, type: "single", joke: "A joke"}), {status: 200});
    };

    await jokeApiClient.getRandomJoke("../info");

    assert.equal(requestedUrl, "https://v2.jokeapi.dev/joke/..%2Finfo?safe-mode");
});

test("JokeAPI classifies no matching joke as JOKE_NOT_FOUND", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        error: true,
        internalError: false,
        code: 106,
        message: "No matching joke found",
    }), {status: 400});

    await assert.rejects(jokeApiClient.getRandomJoke("Foo"), {code: "JOKE_NOT_FOUND"});
});

test("JokeAPI rejects other errors and malformed successful responses", async (t) => {
    for (const [body, status] of [
        [{error: true, internalError: true, code: 100}, 500],
        [{error: false, type: "single"}, 200],
        [{error: false, type: "twopart", setup: "Only setup"}, 200],
    ]) {
        await t.test(JSON.stringify(body), async () => {
            globalThis.fetch = async () => new Response(JSON.stringify(body), {status});

            await assert.rejects(jokeApiClient.getRandomJoke("Any"), /Joke service unavailable/);
        });
    }
});

test("Dog CEO returns a random image URL", async () => {
    let requestedUrl;
    globalThis.fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({
            message: "https://images.dog.ceo/breeds/retriever-golden/example.jpg",
            status: "success",
        }), {status: 200});
    };

    const result = await dogApiClient.getRandomImage();

    assert.equal(requestedUrl, "https://dog.ceo/api/breeds/image/random");
    assert.equal(result, "https://images.dog.ceo/breeds/retriever-golden/example.jpg");
});

test("Dog CEO rejects malformed successful responses", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        message: "not a URL",
        status: "success",
    }), {status: 200});

    await assert.rejects(dogApiClient.getRandomImage(), /Dog service unavailable/);
});

test("Telegram sends a photo by public URL with a caption", async () => {
    let request;
    globalThis.fetch = async (url, options) => {
        request = {url, options};
        return new Response(JSON.stringify({ok: true, result: {message_id: 1}}), {status: 200});
    };

    const result = await telegramApiClient.sendPhoto(17, "https://example.test/dog.jpg", "A dog");

    assert.equal(request.url, "https://api.telegram.org/bottest-telegram-token/sendPhoto");
    assert.equal(request.options.method, "POST");
    assert.deepEqual(JSON.parse(request.options.body), {
        chat_id: 17,
        photo: "https://example.test/dog.jpg",
        caption: "A dog",
    });
    assert.deepEqual(result, {message_id: 1});
});

test("Frankfurter identifies an unknown currency", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        status: 422,
        message: "invalid currency: XXX",
    }), {status: 422});

    await assert.rejects(
        frankfurterApiClient.getRate("USD", "XXX"),
        (error) => error.code === "UNKNOWN_CURRENCY",
    );
});

test("Frankfurter does not classify an undocumented 422 payload as an unknown currency", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        status: 422,
        message: "rate cannot be calculated",
    }), {status: 422});

    await assert.rejects(
        frankfurterApiClient.getRate("USD", "EUR"),
        (error) => error.message === "Frankfurter service unavailable"
            && error.code === undefined,
    );
});

test("Frankfurter rejects an incomplete successful response", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({rate: 0.89318}), {status: 200});

    await assert.rejects(
        frankfurterApiClient.getRate("USD", "EUR"),
        /Frankfurter service unavailable/,
    );
});

test("Frankfurter hides provider failures behind a service error", async () => {
    globalThis.fetch = async () => new Response("Bad gateway", {status: 502});

    await assert.rejects(
        frankfurterApiClient.getRate("USD", "EUR"),
        (error) => error.message === "Frankfurter service unavailable" && error.code === undefined,
    );
});

test("WeatherAPI requests Russian current weather, encodes the city and key, and flattens the response", async () => {
    let requestedUrl;
    const payload = {
        location: {name: "New York", country: "United States", localtime: "2026-11-11 08:30"},
        current: {
            temp_c: 9,
            feelslike_c: 7.1,
            condition: {text: "Облачно"},
            wind_kph: 11.2,
            humidity: 70,
        },
    };
    globalThis.fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify(payload), {status: 200});
    };

    const result = await weatherApiClient.getCurrentWeather("New York");

    assert.equal(
        requestedUrl,
        "https://api.weatherapi.com/v1/current.json?key=weather+key&q=New+York&lang=ru",
    );
    assert.deepEqual(result, {
        city: "New York",
        country: "United States",
        localTime: "2026-11-11 08:30",
        description: "Облачно",
        temperatureC: 9,
        feelsLikeC: 7.1,
        windKph: 11.2,
        humidity: 70,
    });
});

test("WeatherAPI identifies a city that was not found", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        error: {code: 1006, message: "No matching location found."},
    }), {status: 400});

    await assert.rejects(
        weatherApiClient.getCurrentWeather("Nowhereville"),
        (error) => error.code === "CITY_NOT_FOUND",
    );
});

test("WeatherAPI rejects an incomplete successful response", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        location: {name: "Minsk"},
        current: {temp_c: 3},
    }), {status: 200});

    await assert.rejects(
        weatherApiClient.getCurrentWeather("Minsk"),
        /Weather service unavailable/,
    );
});

test("WeatherAPI treats invalid credentials as service unavailability without exposing the key", async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({
        error: {code: 2006, message: "API key provided is invalid"},
    }), {status: 401});

    await assert.rejects(
        weatherApiClient.getCurrentWeather("Minsk"),
        (error) => error.message === "Weather service unavailable"
            && !error.message.includes(process.env.WEATHER_API_KEY),
    );
});

for (const [status, code] of [
    [401, 1002],
    [400, 1003],
    [400, 1005],
    [403, 2007],
    [403, 2008],
    [403, 2009],
    [429, 2012],
    [400, 9999],
]) {
    test(`WeatherAPI maps HTTP ${status} / code ${code} to service unavailability`, async () => {
        globalThis.fetch = async () => new Response(JSON.stringify({
            error: {code, message: "provider error"},
        }), {status});

        await assert.rejects(
            weatherApiClient.getCurrentWeather("Minsk"),
            (error) => error.message === "Weather service unavailable"
                && error.code === undefined,
        );
    });
}
