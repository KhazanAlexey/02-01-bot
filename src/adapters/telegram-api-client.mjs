import {config} from "../config.mjs";

// ADAPTER — HTTP-доступ к Telegram Bot API
export const telegramApiClient = {
    baseUrl: `https://api.telegram.org/bot${config.telegramToken}`,

    async getUpdates(offset) {
        return this.unwrap(await fetch(`${this.baseUrl}/getUpdates?offset=${offset}`));
    },

    async sendMessage(chatId, text) {
        return this.unwrap(await fetch(`${this.baseUrl}/sendMessage`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({chat_id: chatId, text}),
        }));
    },

    async sendPhoto(chatId, photo, caption) {
        return this.unwrap(await fetch(`${this.baseUrl}/sendPhoto`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({chat_id: chatId, photo, caption}),
        }));
    },

    async setWebhook(url, secretToken) {
        return this.unwrap(await fetch(`${this.baseUrl}/setWebhook`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({url, secret_token: secretToken}),
        }));
    },

    async unwrap(response) {
        const data = await response.json();
        if (!data.ok) throw new Error(`Telegram error ${data.error_code}: ${data.description}`);
        return data.result;
    },

};

