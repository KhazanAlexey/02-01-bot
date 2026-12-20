// Presentation: формирует тексты ответа для случайной шутки
export const jokePresenter = {
    // Dark не предлагаем: в safe-mode в ней нет шуток
    categories: ["Any", "Misc", "Programming", "Pun", "Spooky", "Christmas"],

    joke({text, punchline}) {
        return punchline ? `😂 ${text}\n\n${punchline}` : `😂 ${text}`;
    },

    jokeNotFound(category) {
        return `🤷 Не нашёл шуток в категории «${category}». Доступные категории: ${this.categories.join(", ")}.`;
    },

    jokeUnavailable() {
        return "⚠️ Не получилось найти шутку, попробуй позже.";
    },
};
