import { auth } from './firebase';

export type AiAction = 'chat' | 'insights' | 'scan-receipt';

/**
 * Calls the secured AI endpoints with the signed-in user's Firebase ID token.
 * Throws an Error with a user-friendly message on any failure.
 */
export async function aiPost<T>(action: AiAction, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to use AI features.');
  }
  const token = await user.getIdToken();

  let res: Response;
  try {
    res = await fetch(`/api/ai/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'You are offline. AI features need an internet connection.'
        : 'Could not reach the AI service. Please try again.',
    );
  }

  const raw = await res.text();
  let data: Record<string, unknown> | null = null;
  if (raw && raw.trim().length > 0) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        data = parsed as Record<string, unknown>;
      }
    } catch {
      // Check if the response was an HTML page (e.g. reverse proxy or dev fallback)
      const isHtml = /<!doctype html>|<html[\s>]/i.test(raw);
      if (isHtml) {
        throw new Error(
          'The AI service is initializing or returned an unexpected page. Please check that GEMINI_API_KEY is configured in Settings > Secrets or .env, and try again in a moment.',
        );
      }
      throw new Error(
        res.ok
          ? 'The AI service returned an unreadable response format. Please try again.'
          : `AI service error (${res.status}). Please check your GEMINI_API_KEY configuration.`,
      );
    }
  }

  if (!res.ok) {
    const errorMessage =
      (data?.error as string | undefined) ||
      `AI service error (${res.status}): ${res.statusText || 'Request failed'}.`;
    throw new Error(errorMessage);
  }

  if (!data) {
    throw new Error('Received an empty response from the AI service. Please try again.');
  }

  return data as T;
}
