// Application: получает случайную шутку (из любой или указанной категории) и отправляет её пользователю
import {jokeApiClient} from "../adapters/joke-api-client.mjs";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {jokePresenter} from "../presentation/joke-presenter.mjs";

export const jokeUseCase = {
    defaultCategory: "Any",

    async execute({chatId, category}) {
        let text;

        try {
            const joke = await jokeApiClient.getRandomJoke(category ?? this.defaultCategory);
            text = jokePresenter.joke(joke);
        } catch (error) {
            text = error.code === "JOKE_NOT_FOUND"
                ? jokePresenter.jokeNotFound(category ?? this.defaultCategory)
                : jokePresenter.jokeUnavailable();
        }

        await telegramApiClient.sendMessage(chatId, text);
    },
};
