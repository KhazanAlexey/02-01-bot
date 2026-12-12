import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {weatherApiClient} from "../adapters/weather-api-client.mjs";
import {getWeatherPresenter} from "../presentation/get-weather-presenter.mjs";

// APPLICATION — сценарий /weather: решает, что и кому ответить; текст берёт у presenter
export const getWeatherUseCase = {
    async execute({chatId, city}) {
        if (!city) {
            await telegramApiClient.sendMessage(chatId, getWeatherPresenter.cityMissing());
            return;
        }

        let text;
        try {
            const weather = await weatherApiClient.getCurrentWeather(city);
            text = getWeatherPresenter.weather(weather);
        } catch (error) {
            text = error.code === "CITY_NOT_FOUND"
                ? getWeatherPresenter.cityNotFound(city)
                : getWeatherPresenter.weatherUnavailable();
        }

        await telegramApiClient.sendMessage(chatId, text);
    },
};
