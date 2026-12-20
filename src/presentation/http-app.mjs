import {Hono} from "hono";
import {telegramWebhookRouter} from "./telegram-webhook-router.mjs";

// PRESENTATION — HTTP-приложение Hono: собирает роутеры и обрабатывает ошибки
export const httpApp = new Hono();

// Под-роутеры монтируются по префиксу: POST /telegram/webhook
httpApp.get("/health", (c) => c.json({status: "ok"}));

httpApp.route("/telegram", telegramWebhookRouter);

httpApp.notFound((c) => c.json({error: "Not Found -) "}, 404));

httpApp.onError((err, c) => {
    console.error(err);
    return c.json({error: "Internal Server Error"}, 500);
});
