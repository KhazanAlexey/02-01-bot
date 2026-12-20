// Presentation: формирует тексты ответа для случайной шутки
export const jokePresenter = {
    joke(joke) {
        return `😂 ${joke}`;
    },

    jokeUnavailable() {
        return "⚠️ Не получилось найти шутку, попробуй позже.";
    },
};
