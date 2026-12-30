/**
 * Helper to submit React SPA forms to Netlify Forms via URL-encoded POST to "/".
 * Works seamlessly alongside Firebase Firestore persistence.
 * Fails silently when running outside Netlify (e.g. local Vite dev server or preview).
 */
export async function submitNetlifyForm(
  formName: string,
  fields: Record<string, string | number | boolean | undefined | null>
): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return;
  }

  try {
    const params = new URLSearchParams();
    params.append('form-name', formName);
    params.append('bot-field', '');

    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue;
      if (typeof value === 'boolean') {
        params.append(key, value ? 'Ja' : 'Nee');
      } else {
        params.append(key, String(value));
      }
    }

    await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
  } catch {
    // Non-blocking: ignore errors outside Netlify hosting (Firebase still persists data)
  }
}
