import dotenv from "dotenv";

export function loadConfig() {
  dotenv.config({ quiet: true });

  const [, , flag, prompt] = process.argv;
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  return {
    apiKey,
    baseURL: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
    isFree: process.env.USE_FREE,
    prompt,
  };
}
