import "dotenv/config";
import { GoogleGenerativeAI, type GenerativeModel } from "@google/generative-ai";

let client: GoogleGenerativeAI | null = null;

function requireApiKey(): string {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) {
        throw new Error("GEMINI_API_KEY is not set");
    }
    return key;
}

/** Cliente singleton (Google AI Studio / Gemini API). */
export function getGeminiClient(): GoogleGenerativeAI {
    if (!client) {
        client = new GoogleGenerativeAI(requireApiKey());
    }
    return client;
}

/**
 * Modelo gerador. `GEMINI_MODEL` no `.env` ou o default (flash).
 * Lista atual: https://ai.google.dev/gemini-api/docs/models/gemini
 */
export function getGeminiModel(modelId?: string): GenerativeModel {
    const id =
        modelId?.trim() ||
        process.env.GEMINI_MODEL?.trim() ||
        "gemini-2.0-flash";
    return getGeminiClient().getGenerativeModel({ model: id });
}
