// Adapter: получает URL случайной фотографии собаки из Dog CEO
const createServiceUnavailableError = () => new Error("Dog service unavailable");

const isHttpUrl = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
};

export const dogApiClient = {
    baseUrl: "https://dog.ceo",

    async getRandomImage() {
        const response = await fetch(`${this.baseUrl}/api/breeds/image/random`);
        let data;

        try {
            data = await response.json();
        } catch {
            throw createServiceUnavailableError();
        }

        if (!response.ok || data.status !== "success" || !isHttpUrl(data.message)) {
            throw createServiceUnavailableError();
        }

        return data.message;
    },
};
