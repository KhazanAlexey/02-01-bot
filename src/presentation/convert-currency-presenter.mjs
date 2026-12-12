// PRESENTATION — presenter /convert: только строки ответа, без запросов и решений
export const convertCurrencyPresenter = {
    formatHint: "Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR",

    converted({amount, from, to, result, rate, date}) {
        return [
            `💱 ${this.formatNumber(amount)} ${from} = ${this.formatNumber(result)} ${to}`,
            `Курс на ${date}: 1 ${from} = ${this.formatNumber(rate, 8, false)} ${to}`,
        ].join("\n");
    },

    // Одинаковые валюты считаются локально, поэтому даты курса нет
    sameCurrency({amount, currency}) {
        const formattedAmount = this.formatNumber(amount);

        return [
            `💱 ${formattedAmount} ${currency} = ${formattedAmount} ${currency}`,
            `Курс: 1 ${currency} = 1 ${currency}`,
        ].join("\n");
    },

    invalidRequest() {
        return `🤔 Не понял запрос.\n${this.formatHint}`;
    },

    // currency — код, который отверг сервис; если его нет, называем обе запрошенные валюты
    unknownCurrency({currency, from, to}) {
        return `❌ Не знаю такую валюту (${currency ?? `${from} или ${to}`}).\n${this.formatHint}`;
    },

    ratesUnavailable() {
        return "⚠️ Сервис курсов сейчас недоступен, попробуй позже.";
    },

    // По умолчанию до 4 знаков после запятой и разделитель тысяч: 1152.375 → "1,152.375"
    formatNumber(value, maximumFractionDigits = 4, useGrouping = true) {
        return value.toLocaleString("en-US", {maximumFractionDigits, useGrouping});
    },
};
