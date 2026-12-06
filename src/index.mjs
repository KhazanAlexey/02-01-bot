import {serve} from "@hono/node-server";
import {telegramApiClient} from "./adapters/telegram-api-client.mjs";
import {config} from "./config.mjs";
import {httpApp} from "./presentation/http-app.mjs";

serve({fetch: httpApp.fetch, port: config.port}, async (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);

    // Публичный HTTPS-адрес туннеля (cloudflared) + путь вебхука
    const webhookUrl = `${config.webhookUrl}/telegram/webhook`;

    try {
        const result = await telegramApiClient.setWebhook(webhookUrl, config.webhookSecret);
        console.log("setWebhook:", result);
    } catch (error) {
        console.error(error.message);
    }
});
