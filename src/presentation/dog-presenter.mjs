// Presentation: формирует тексты ответа для случайной фотографии собаки
export const dogPresenter = {
    dog() {
        return "🐶 Вот твоя случайная собака!";
    },

    dogUnavailable() {
        return "⚠️ Не получилось найти собаку, попробуй позже.";
    },
};
