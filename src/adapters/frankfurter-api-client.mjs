const createServiceUnavailableError = () => new Error("Frankfurter service unavailable");

const isRateResponse = (data) => typeof data?.date === "string"
    && typeof data.base === "string"
    && typeof data.quote === "string"
    && Number.isFinite(data.rate)
    && data.rate > 0;

// ADAPTER — HTTP-клиент Frankfurter: получает курс и классифицирует ошибки валют
export const frankfurterApiClient = {
    baseUrl: "https://api.frankfurter.dev",

    async getRate(from, to) {
        const fromCode = encodeURIComponent(from.toLowerCase());
        const toCode = encodeURIComponent(to.toLowerCase());
        const response = await fetch(`${this.baseUrl}/v2/rate/${fromCode}/${toCode}`);
        let data;

        try {
            data = await response.json();
        } catch {
            throw createServiceUnavailableError();
        }

        if (response.status === 422) {
            const currency = data.message?.match(/^invalid currency:\s*([a-z0-9]+)$/i)?.[1];

            if (currency) {
                const error = new Error("Unknown currency");
                error.code = "UNKNOWN_CURRENCY";
                error.currency = currency;
                throw error;
            }
        }

        if (!response.ok || !isRateResponse(data)) {
            throw createServiceUnavailableError();
        }

        return data;
    },
};
