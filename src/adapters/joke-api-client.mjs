// Adapter: получает случайные шутки из JokeAPI v2 (только безопасные, safe-mode)
const createServiceUnavailableError = () => new Error("Joke service unavailable");

// 106 — «No matching joke found»: неизвестная категория или в ней нет безопасных шуток
const NO_MATCHING_JOKE_CODE = 106;

const isNonEmptyString = (value) => typeof value === "string" && value.trim() !== "";

export const jokeApiClient = {
    baseUrl: "https://v2.jokeapi.dev",

    async getRandomJoke(category) {
        const response = await fetch(`${this.baseUrl}/joke/${encodeURIComponent(category)}?safe-mode`);
        let data;

        try {
            data = await response.json();
        } catch {
            throw createServiceUnavailableError();
        }

        if (data?.error === true && data.code === NO_MATCHING_JOKE_CODE) {
            const error = new Error("Joke not found");
            error.code = "JOKE_NOT_FOUND";
            throw error;
        }

        if (!response.ok || data?.error !== false) {
            throw createServiceUnavailableError();
        }

        // Отдаём плоский объект: у шутки из одной части punchline нет
        if (data.type === "single" && isNonEmptyString(data.joke)) {
            return {text: data.joke};
        }

        if (data.type === "twopart" && isNonEmptyString(data.setup) && isNonEmptyString(data.delivery)) {
            return {text: data.setup, punchline: data.delivery};
        }

        throw createServiceUnavailableError();
    },
};
