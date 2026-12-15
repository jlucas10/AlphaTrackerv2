import type { Page, Route } from '@playwright/test';

/**
 * Teaching note (network mocking): `page.route(pattern, handler)` intercepts matching browser requests so
 * the test controls the response. We use it for (1) the AI assistant, which would otherwise call a paid
 * LLM, and (2) failure modes that are hard to trigger on a real server (HTTP 500, 429, 503).
 *
 * The app (localhost:5173) calls APIs on other origins (8080, 8000), so the browser sends a CORS
 * preflight first. A mock has to answer that too, otherwise the browser blocks the "response".
 */
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization,content-type',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'access-control-expose-headers': 'retry-after',
};

export interface MockResponse {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
}

/** Mock every call matching `url` (and, optionally, only one HTTP method); other methods pass through. */
export async function mockApi(page: Page, url: string | RegExp, response: MockResponse, method?: string) {
  await page.route(url, async (route: Route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (method && req.method() !== method) return route.fallback();
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      headers: { ...CORS, ...response.headers },
      body: JSON.stringify(response.body ?? {}),
    });
  });
}
