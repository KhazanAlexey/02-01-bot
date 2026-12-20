// PRESENTATION — presenter /start: только текст приветствия
export const startGreetingPresenter = {
    greeting(firstName) {
        const hello = firstName ? `👋 Привет, ${firstName}!` : "👋 Привет!";

        return [
            `${hello} Я умею конвертировать валюты, показывать погоду, шутить и присылать собак.`,
            "Попробуй, например:",
            "/convert 100 USD EUR",
            "/weather Минск",
            "/joke",
            "/dog",
        ].join("\n");
    },
};
