import OpenAI from "openai";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEEPSEEK_CHAT_MODEL = "deepseek/deepseek-chat-v3-0324:free";
const DEEPSEEK_PRO_MODEL = "deepseek/deepseek-r1:free";

let deepseekClient: OpenAI | null = null;

function getClient(): OpenAI {
  if (deepseekClient) return deepseekClient;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("DeepSeek requires OPENROUTER_API_KEY to be configured.");
  }
  deepseekClient = new OpenAI({
    apiKey,
    baseURL: OPENROUTER_BASE_URL,
    defaultHeaders: {
      "HTTP-Referer": "https://al-wakeelo.replit.app",
      "X-Title": "Al Wakeelo Legal Assistant",
    },
  });
  return deepseekClient;
}

export function isDeepSeekAvailable(): boolean {
  return !!process.env.OPENROUTER_API_KEY;
}

export function getDeepSeekModelName(): string {
  return DEEPSEEK_CHAT_MODEL;
}

export function getDeepSeekProModelName(): string {
  return DEEPSEEK_PRO_MODEL;
}

interface DeepSeekChatOptions {
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  maxTokens?: number;
  model?: string;
}

interface DeepSeekResponse {
  content: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}

export async function chatWithDeepSeek(options: DeepSeekChatOptions): Promise<DeepSeekResponse> {
  const client = getClient();
  const model = options.model || DEEPSEEK_CHAT_MODEL;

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

export async function chatWithDeepSeekPro(options: Omit<DeepSeekChatOptions, "model">): Promise<DeepSeekResponse> {
  return chatWithDeepSeek({ ...options, model: DEEPSEEK_PRO_MODEL });
}

export async function* streamWithDeepSeek(options: DeepSeekChatOptions): AsyncGenerator<string> {
  const client = getClient();
  const model = options.model || DEEPSEEK_CHAT_MODEL;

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
