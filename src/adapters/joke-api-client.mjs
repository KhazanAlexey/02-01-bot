// Adapter: получает случайные шутки из icanhazdadjoke
import {config} from "../config.mjs";

const createServiceUnavailableError = () => new Error("Joke service unavailable");

export const jokeApiClient = {
    baseUrl: "https://icanhazdadjoke.com",

    async getRandomJoke() {
        const response = await fetch(`${this.baseUrl}/`, {
            headers: {
                Accept: "application/json",
                "User-Agent": `02-01-bot (${config.webhookUrl})`,
            },
        });
        let data;

        try {
            data = await response.json();
        } catch {
            throw createServiceUnavailableError();
        }

        if (!response.ok || typeof data.joke !== "string" || !data.joke.trim()) {
            throw createServiceUnavailableError();
        }

        return data.joke;
    },
};
