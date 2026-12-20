// PRESENTATION — presenter нераспознанного сообщения: только текст подсказки
export const unrecognizedMessagePresenter = {
    // Только полезные команды; /start намеренно не показываем
    hint() {
        return [
            "Рад буду помочь, выбери команду:",
            "/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR",
            "/weather <город> — погода сейчас, например /weather Минск",
            "/joke [категория] — случайная шутка, например /joke Programming",
            "/dog — случайная фотография собаки",
        ].join("\n");
    },
};
