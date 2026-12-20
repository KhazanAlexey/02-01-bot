import {Hono} from "hono";
import {convertCurrencyUseCase} from "../application/convert-currency-use-case.mjs";
import {startGreetingUseCase} from "../application/start-greeting-use-case.mjs";
import {unrecognizedMessageUseCase} from "../application/unrecognized-message-use-case.mjs";
import {getWeatherUseCase} from "../application/get-weather-use-case.mjs";
import {jokeUseCase} from "../application/joke-use-case.mjs";
import {dogUseCase} from "../application/dog-use-case.mjs";
import {config} from "../config.mjs";

// Монтируется в httpApp под /telegram, поэтому итоговый маршрут — POST /telegram/webhook
export const telegramWebhookRouter = new Hono();

const amountPattern = /^\d+(?:[.,]\d+)?$/;

const executeUseCase = (useCase, input) => {
    useCase.execute(input).catch((error) => console.error(error.message));
};

const parseConvertInput = (parts) => {
    const [, rawAmount, from, to] = parts;
    const amount = parts.length === 4 && amountPattern.test(rawAmount ?? "")
        ? Number(rawAmount.replace(",", "."))
        : undefined;

    return {amount, from, to};
};

telegramWebhookRouter.post("/webhook", async (c) => {
    if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== config.webhookSecret) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const update = await c.req.json();
    const message = update.message;

    if (!message) {
        return c.json({});
    }

    const chatId = message.chat.id;
    const parts = typeof message.text === "string" && message.text.trim()
        ? message.text.trim().split(/\s+/)
        : [];
    const command = parts[0]?.split("@")[0].toLowerCase();

    if (command === "/start") {
        executeUseCase(startGreetingUseCase, {chatId, firstName: message.from?.first_name});
    } else if (command === "/convert") {
        executeUseCase(convertCurrencyUseCase, {chatId, ...parseConvertInput(parts)});
    } else if (command === "/weather") {
        executeUseCase(getWeatherUseCase, {chatId, city: parts.slice(1).join(" ")});
    } else if (command === "/joke") {
        executeUseCase(jokeUseCase, {chatId, category: parts[1]});
    } else if (command === "/dog") {
        executeUseCase(dogUseCase, {chatId});
    } else {
        executeUseCase(unrecognizedMessageUseCase, {chatId});
    }

    return c.json({});
});
