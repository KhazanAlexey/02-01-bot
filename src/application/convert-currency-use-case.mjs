import {frankfurterApiClient} from "../adapters/frankfurter-api-client.mjs";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {convertCurrencyPresenter} from "../presentation/convert-currency-presenter.mjs";

// APPLICATION — сценарий /convert: решает, что и кому ответить; текст берёт у presenter
export const convertCurrencyUseCase = {
    // amount — число, from/to — коды валют; что вызывающий не смог разобрать, приходит как undefined
    async execute({chatId, amount, from, to}) {
        if (!this.isValid({amount, from, to})) {
            await telegramApiClient.sendMessage(chatId, convertCurrencyPresenter.invalidRequest());
            return;
        }

        from = from.toUpperCase();
        to = to.toUpperCase();

        if (from === to) {
            await telegramApiClient.sendMessage(
                chatId,
                convertCurrencyPresenter.sameCurrency({amount, currency: from}),
            );
            return;
        }

        let text;
        try {
            const {date, rate} = await frankfurterApiClient.getRate(from, to);
            text = convertCurrencyPresenter.converted({amount, from, to, result: amount * rate, rate, date});
        } catch (error) {
            text = error.code === "UNKNOWN_CURRENCY"
                ? convertCurrencyPresenter.unknownCurrency({currency: error.currency, from, to})
                : convertCurrencyPresenter.ratesUnavailable();
        }

        await telegramApiClient.sendMessage(chatId, text);
    },

    isValid({amount, from, to}) {
        const currencyPattern = /^[a-z]{3}$/i;
        return Number.isFinite(amount) && amount > 0
            && currencyPattern.test(from ?? "") && currencyPattern.test(to ?? "");
    },
};
