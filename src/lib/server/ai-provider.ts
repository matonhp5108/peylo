export type AiMessage = {
  role: "system" | "user";
  content: string;
};

export interface AiProvider {
  generateJson<T>(messages: AiMessage[]): Promise<T>;
}

export class AiProviderExhaustedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiProviderExhaustedError";
  }
}

type GeminiErrorPayload = {
  error?: {
    message?: string;
    status?: string;
    details?: Array<{
      "@type"?: string;
      retryDelay?: string;
      violations?: Array<{
        quotaMetric?: string;
        quotaId?: string;
        quotaDimensions?: Record<string, string>;
        quotaValue?: string;
        subject?: string;
        description?: string;
      }>;
    }>;
  };
};

type GeminiResponse = {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
};

type GeminiApiKey = {
  name: string;
  value: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatWait(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 90) return `${seconds}s`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 90) return `${minutes}m`;
  return `${Math.ceil(minutes / 60)}h`;
}

function parseRetryAfter(value: string | null) {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const dateMs = Date.parse(value);
  if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now());
  return null;
}

function parseRetryDelay(value: string | undefined) {
  if (!value) return null;
  const match = value.match(/^(\d+(?:\.\d+)?)s$/);
  if (!match) return null;
  return Math.max(0, Number(match[1]) * 1000);
}

function inferRetryDelayFromQuota(quotaDescription: string) {
  if (/per\s*day|perday/i.test(quotaDescription)) return 24 * 60 * 60 * 1000;
  if (/per\s*hour|perhour/i.test(quotaDescription)) return 60 * 60 * 1000;
  if (/per\s*minute|perminute/i.test(quotaDescription)) return 60 * 1000;
  return 60 * 1000;
}

async function readGeminiError(response: Response) {
  const text = await response.text();
  let payload: GeminiErrorPayload | null = null;
  try {
    payload = JSON.parse(text) as GeminiErrorPayload;
  } catch {
    payload = null;
  }

  const retryFromHeader = parseRetryAfter(response.headers.get("retry-after"));
  const retryFromPayload =
    payload?.error?.details
      ?.map((detail) => parseRetryDelay(detail.retryDelay))
      .find((delay): delay is number => delay !== null) ?? null;
  const violations =
    payload?.error?.details?.flatMap((detail) => detail.violations ?? []) ?? [];
  const quotaDetails = violations
    .map((violation) =>
      [
        violation.quotaId,
        violation.quotaMetric,
        violation.quotaDimensions
          ? Object.entries(violation.quotaDimensions)
              .map(([key, value]) => `${key}=${value}`)
              .join(",")
          : null,
        violation.description,
      ]
        .filter(Boolean)
        .join(" | "),
    )
    .filter(Boolean);

  return {
    message: payload?.error?.message ?? text.slice(0, 500),
    retryAfterMs: retryFromHeader ?? retryFromPayload,
    quotaDescription: quotaDetails.length
      ? quotaDetails.join(" || ")
      : payload?.error?.status ?? "unknown Gemini quota",
  };
}

class GeminiProvider implements AiProvider {
  private keyIndex = 0;

  constructor(
    private readonly apiKeys: GeminiApiKey[],
    private readonly model: string,
  ) {}

  async generateJson<T>(messages: AiMessage[]): Promise<T> {
    const systemInstruction = messages
      .filter((message) => message.role === "system")
      .map((message) => message.content)
      .join("\n\n");
    const prompt = messages
      .filter((message) => message.role === "user")
      .map((message) => message.content)
      .join("\n\n");
    const errors: string[] = [];
    const startIndex = this.keyIndex;

    for (let attempt = 0; attempt < this.apiKeys.length; attempt += 1) {
      const index = (startIndex + attempt) % this.apiKeys.length;
      const apiKey = this.apiKeys[index];
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey.value,
            },
            body: JSON.stringify({
              systemInstruction: systemInstruction
                ? { parts: [{ text: systemInstruction }] }
                : undefined,
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.35,
                responseMimeType: "application/json",
              },
            }),
          },
        );

        if (!response.ok) {
          const detail = await readGeminiError(response);
          if (response.status === 429) {
            const waitMs =
              detail.retryAfterMs ??
              inferRetryDelayFromQuota(detail.quotaDescription);
            console.warn(
              `${apiKey.name} hit Gemini rate limit: ${detail.quotaDescription}. Waiting ${formatWait(waitMs)} before retrying.`,
            );
            await sleep(waitMs);
            attempt -= 1;
            continue;
          } else {
            console.warn(
              `${apiKey.name} failed with ${response.status}; trying the next API key.`,
            );
          }
          throw new Error(`${response.status}: ${detail.message}`);
        }

        const payload = (await response.json()) as GeminiResponse;
        const content = payload.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? "")
          .join("");
        if (!content) throw new Error("Gemini returned no content");

        const parsed = JSON.parse(content) as T;
        this.keyIndex = index;
        return parsed;
      } catch (error) {
        errors.push(
          `${apiKey.name}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        this.keyIndex = (index + 1) % this.apiKeys.length;
      }
    }

    throw new AiProviderExhaustedError(
      `All Gemini API keys failed: ${errors.join(" | ")}`,
    );
  }
}

export function getAiProvider(): AiProvider {
  const apiKeys = ["API", "API2", "API3", "API4", "API5", "API6"]
    .map((name) => ({ name, value: process.env[name] }))
    .filter((key): key is GeminiApiKey => Boolean(key.value));
  if (!apiKeys.length) {
    throw new Error("At least one Gemini API key (API through API6) is required");
  }

  return new GeminiProvider(
    apiKeys,
    process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  );
}
