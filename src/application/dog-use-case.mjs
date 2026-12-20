// Application: получает случайную фотографию собаки и отправляет её пользователю
import {dogApiClient} from "../adapters/dog-api-client.mjs";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {dogPresenter} from "../presentation/dog-presenter.mjs";

export const dogUseCase = {
    async execute({chatId}) {
        let imageUrl;

        try {
            imageUrl = await dogApiClient.getRandomImage();
        } catch {
            await telegramApiClient.sendMessage(chatId, dogPresenter.dogUnavailable());
            return;
        }

        await telegramApiClient.sendPhoto(chatId, imageUrl, dogPresenter.dog());
    },
};
