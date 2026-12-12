import {config} from "../config.mjs";

const createServiceUnavailableError = () => new Error("Weather service unavailable");

const isCurrentWeatherResponse = (data) => typeof data?.location?.name === "string"
    && typeof data.location.country === "string"
    && typeof data.location.localtime === "string"
    && typeof data.current?.condition?.text === "string"
    && Number.isFinite(data.current.temp_c)
    && Number.isFinite(data.current.feelslike_c)
    && Number.isFinite(data.current.wind_kph)
    && Number.isFinite(data.current.humidity);

// ADAPTER — HTTP-клиент WeatherAPI: получает погоду и классифицирует неизвестный город
export const weatherApiClient = {
    baseUrl: "https://api.weatherapi.com",

    async getCurrentWeather(city) {
        const searchParams = new URLSearchParams({
            key: config.weatherApiKey,
            q: city,
            lang: "ru",
        });
        const response = await fetch(`${this.baseUrl}/v1/current.json?${searchParams}`);
        let data;

        try {
            data = await response.json();
        } catch {
            throw createServiceUnavailableError();
        }

        if (response.status === 400 && data.error?.code === 1006) {
            const error = new Error("City not found");
            error.code = "CITY_NOT_FOUND";
            throw error;
        }

        if (!response.ok || !isCurrentWeatherResponse(data)) {
            throw createServiceUnavailableError();
        }

        // Отдаём плоский объект, чтобы формат WeatherAPI не утекал выше адаптера
        return {
            city: data.location.name,
            country: data.location.country,
            localTime: data.location.localtime,
            description: data.current.condition.text,
            temperatureC: data.current.temp_c,
            feelsLikeC: data.current.feelslike_c,
            windKph: data.current.wind_kph,
            humidity: data.current.humidity,
        };
    },
};
