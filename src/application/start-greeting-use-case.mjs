import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {startGreetingPresenter} from "../presentation/start-greeting-presenter.mjs";

// APPLICATION — сценарий /start: отправляет приветствие, текст берёт у presenter
export const startGreetingUseCase = {
    async execute({chatId, firstName}) {
        await telegramApiClient.sendMessage(chatId, startGreetingPresenter.greeting(firstName));
    },
};
