// CONFIGURATION — обязательные переменные окружения приложения
const requireEnvironmentVariable = (name) => {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
};

export const config = {
    telegramToken: requireEnvironmentVariable("TELEGRAM_TOKEN"),
    webhookSecret: requireEnvironmentVariable("WEBHOOK_SECRET"),
    webhookUrl: requireEnvironmentVariable("WEBHOOK_URL"),
    weatherApiKey: requireEnvironmentVariable("WEATHER_API_KEY"),
    port: Number(process.env.PORT ?? 3000),
};
