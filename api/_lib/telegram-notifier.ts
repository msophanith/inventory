export interface TelegramSendResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
}

export interface TelegramNotifierOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  logger?: Pick<Console, 'warn' | 'error'>;
}

const DEFAULT_TELEGRAM_TIMEOUT_MS = 3_000;
const MAX_RETRY_DELAY_MS = 2_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function stripHtmlTags(text: string): string {
  return text.replace(/<[^>]*>/g, '');
}

async function postTelegramPayload(
  botToken: string,
  body: Record<string, unknown>,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<Response> {
  return fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
}

export async function sendServerTelegramHtmlMessage(
  htmlMessage: string,
  options: TelegramNotifierOptions = {},
): Promise<TelegramSendResult> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TELEGRAM_TIMEOUT_MS;
  const logger = options.logger ?? console;

  // Strictly server-only environment variables (never VITE_*)
  const botToken = env.TELEGRAM_BOT_TOKEN?.trim() ?? '';
  const chatId = env.TELEGRAM_CHAT_ID?.trim() ?? '';

  if (!botToken || !chatId) {
    logger.warn('[LoginNotification] Telegram server credentials are not configured.');
    return { sent: false, skipped: true, reason: 'missing_credentials' };
  }

  const baseBody = {
    chat_id: chatId,
    text: htmlMessage,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };

  try {
    let response = await postTelegramPayload(botToken, baseBody, fetchImpl, timeoutMs);

    if (response.status === 429) {
      const rateBody = (await response.json().catch(() => null)) as {
        parameters?: { retry_after?: number };
      } | null;
      const retryAfterSec = Number(rateBody?.parameters?.retry_after ?? 1);
      const delayMs = Math.min(Math.max(retryAfterSec, 1) * 1000, MAX_RETRY_DELAY_MS);
      await sleep(delayMs);
      response = await postTelegramPayload(botToken, baseBody, fetchImpl, timeoutMs);
    }

    if (response.ok) {
      return { sent: true };
    }

    if (response.status === 400) {
      const plainBody = {
        chat_id: chatId,
        text: stripHtmlTags(htmlMessage),
        disable_web_page_preview: true,
      };
      const fallbackRes = await postTelegramPayload(botToken, plainBody, fetchImpl, timeoutMs);
      if (fallbackRes.ok) {
        return { sent: true };
      }
      logger.warn(`[LoginNotification] Telegram fallback failed (status=${fallbackRes.status}).`);
      return { sent: false, reason: `http_${fallbackRes.status}` };
    }

    logger.warn(`[LoginNotification] Telegram delivery failed (status=${response.status}).`);
    return { sent: false, reason: `http_${response.status}` };
  } catch {
    logger.warn('[LoginNotification] Telegram delivery failed due to network or timeout error.');
    return { sent: false, reason: 'network_error' };
  }
}
