import type { z, ZodType } from 'zod';

export class ApiError extends Error {
  status: number;
  issues?: z.ZodError['issues'];

  constructor(message: string, status = 500, issues?: z.ZodError['issues']) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

export async function fetchJson<T>(
  url: string,
  schema: ZodType<T>,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) {
        detail = errBody.detail;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(detail, response.status);
  }

  const rawData: unknown = await response.json();
  const parsed = schema.safeParse(rawData);
  if (!parsed.success) {
    throw new ApiError(
      'Respons API tidak sesuai skema validasi',
      422,
      parsed.error.issues
    );
  }
  return parsed.data;
}

export async function downloadFile(url: string, fallbackFilename: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    let detail = `Gagal mengunduh berkas (HTTP ${response.status})`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) {
        detail = errBody.detail;
      }
    } catch {
      // ignore
    }
    throw new ApiError(detail, response.status);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition');
  let filename = fallbackFilename;
  if (disposition) {
    const match = /filename="?([^";]+)"?/i.exec(disposition);
    if (match?.[1]) {
      filename = match[1];
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
