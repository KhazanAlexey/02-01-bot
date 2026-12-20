// Application: получает случайную шутку и отправляет её пользователю
import {jokeApiClient} from "../adapters/joke-api-client.mjs";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {jokePresenter} from "../presentation/joke-presenter.mjs";

export const jokeUseCase = {
    async execute({chatId}) {
        let joke;

        try {
            joke = await jokeApiClient.getRandomJoke();
        } catch {
            await telegramApiClient.sendMessage(chatId, jokePresenter.jokeUnavailable());
            return;
        }

        await telegramApiClient.sendMessage(chatId, jokePresenter.joke(joke));
    },
};
