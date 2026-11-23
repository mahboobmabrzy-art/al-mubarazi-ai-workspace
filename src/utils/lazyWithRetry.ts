import React, { lazy, ComponentType } from 'react';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Resilient React.lazy wrapper that retries transient dynamic module / chunk
 * fetch failures (common on weak mobile networks or after dev server restarts)
 * before surfacing an error to ErrorBoundary.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  retries = 3,
  delayMs = 350
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await wait(delayMs * (attempt + 1));
        }
      }
    }
    throw lastError;
  });
}
