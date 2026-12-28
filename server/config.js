// Server config, all from the environment so nothing sensitive lives in source.
// Copy .env.example to .env and fill these in.
import "dotenv/config";

export const PORT = process.env.PORT || 8000;

// Required for the Vertex AI Gemini calls.
export const GCP_PROJECT_ID = process.env.GCP_PROJECT_ID || "";
export const GCP_LOCATION = process.env.GCP_LOCATION || "europe-west1";
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

// Optional AI Studio API key. When set, Gemini calls use it instead of Vertex
// AI over ADC. The Speech-to-Text fallback still needs ADC regardless.
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

// The interviewer's voice. Without it, interviews run in text only.
export const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "";
