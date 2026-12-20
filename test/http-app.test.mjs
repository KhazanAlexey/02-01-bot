import assert from "node:assert/strict";
import test from "node:test";

process.env.TELEGRAM_TOKEN = "test-telegram-token";
process.env.WEBHOOK_SECRET = "test-webhook-secret";
process.env.PUBLIC_URL = "https://example.test";
process.env.WEATHER_API_KEY = "test-weather-api-key";

const {httpApp} = await import("../src/presentation/http-app.mjs");

test("health endpoint reports that the process is ready", async () => {
    const response = await httpApp.request("/health");

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {status: "ok"});
});
