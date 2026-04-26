"use client";

import { getEnv } from "@/lib/env";

let isInitialized = false;

export async function captureError(error: unknown, context?: Record<string, unknown>) {
  const { NEXT_PUBLIC_SENTRY_DSN } = getEnv();

  if (!NEXT_PUBLIC_SENTRY_DSN) {
    console.error(error, context);
    return;
  }

  const Sentry = await import("@sentry/nextjs");

  if (!isInitialized) {
    Sentry.init({
      dsn: NEXT_PUBLIC_SENTRY_DSN,
      tracesSampleRate: 0.1,
    });
    isInitialized = true;
  }

  Sentry.captureException(error, { extra: context });
}
