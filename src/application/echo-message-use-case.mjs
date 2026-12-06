import {setTimeout as delay} from "node:timers/promises";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";

// APPLICATION — что бот делает с сообщением
export const echoMessageUseCase = {
    replyDelayMs: 5000,

    async execute({chatId, text}) {
        await delay(this.replyDelayMs);
        await telegramApiClient.sendMessage(chatId, `🐒 I repeat after you: ${text}`);
    },
};
