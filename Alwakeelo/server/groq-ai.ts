import OpenAI from "openai";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

let groqClient: OpenAI | null = null;

function getClient(): OpenAI {
  if (groqClient) return groqClient;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Groq is not configured. GROQ_API_KEY is required.");
  }
  groqClient = new OpenAI({
    apiKey,
    baseURL: GROQ_BASE_URL,
  });
  return groqClient;
}

export function isGroqAvailable(): boolean {
  return !!process.env.GROQ_API_KEY;
}

export function getGroqModelName(): string {
  return DEFAULT_MODEL;
}

interface GroqChatOptions {
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  maxTokens?: number;
  model?: string;
}

interface GroqResponse {
  content: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}

export async function chatWithGroq(options: GroqChatOptions): Promise<GroqResponse> {
  const client = getClient();
  const model = options.model || DEFAULT_MODEL;

  const response = await client.chat.completions.create({
    model,
    messages: options.messages,
    max_tokens: options.maxTokens || 8192,
    temperature: 0.7,
  });

  const choice = response.choices[0];
  const content = choice?.message?.content || "No response generated.";

  return {
    content,
    model: response.model || model,
    inputTokens: response.usage?.prompt_tokens,
    outputTokens: response.usage?.completion_tokens,
  };
}

export async function* streamWithGroq(options: GroqChatOptions): AsyncGenerator<string> {
  const client = getClient();
  const model = options.model || DEFAULT_MODEL;

  const stream = await client.chat.completions.create({
    model,
    messages: options.messages,
    max_tokens: options.maxTokens || 8192,
    temperature: 0.7,
    stream: true,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) {
      yield text;
    }
  }
}
