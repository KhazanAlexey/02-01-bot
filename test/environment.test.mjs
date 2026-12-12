import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import test from "node:test";

const configModuleUrl = pathToFileURL(resolve("src/config.mjs")).href;
const requiredEnvironment = {
    TELEGRAM_TOKEN: "test-telegram-token",
    WEBHOOK_SECRET: "test-webhook-secret",
    WEBHOOK_URL: "https://example.test",
    WEATHER_API_KEY: "test-weather-api-key",
};

const importConfig = (environment) => spawnSync(
    process.execPath,
    ["--input-type=module", "--eval", `import(${JSON.stringify(configModuleUrl)})`],
    {
        encoding: "utf8",
        env: environment,
    },
);

for (const variableName of Object.keys(requiredEnvironment)) {
    test(`fails fast when ${variableName} is missing`, () => {
        const environment = {...process.env, ...requiredEnvironment};
        delete environment[variableName];

        const result = importConfig(environment);

        assert.notEqual(result.status, 0);
        assert.match(result.stderr, new RegExp(`Missing required environment variable: ${variableName}`));
        assert.doesNotMatch(result.stderr, /test-telegram-token|test-webhook-secret/);
    });
}

test("loads when all required environment variables are present", () => {
    const result = importConfig({...process.env, ...requiredEnvironment});

    assert.equal(result.status, 0, result.stderr);
});
