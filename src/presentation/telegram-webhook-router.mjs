import {Hono} from "hono";
import {echoMessageUseCase} from "../application/echo-message-use-case.mjs";
import {config} from "../config.mjs";

// Монтируется в httpApp под /telegram, поэтому итоговый маршрут — POST /telegram/webhook
export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post("/webhook", async (c) => {
    if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== config.webhookSecret) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const update = await c.req.json();

    await echoMessageUseCase.execute({
        chatId: update.message.chat.id,
        text: update.message.text,
    });

    return c.json({});
});
