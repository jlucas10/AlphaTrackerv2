import { test, expect } from '../fixtures';
import { mockApi } from '../fixtures/mocks';
import { DashboardPage } from '../pages/DashboardPage';

/**
 * The real assistant calls a paid LLM and takes 4-20 seconds, so it is never used in tests: `/chat` is
 * mocked. This also lets us test failure modes (500, 429) deterministically.
 * Uses the shared saved session: the assistant never creates data.
 */
test.describe('AI assistant (mocked backend)', () => {
  test('shows the answer and what the assistant looked at', async ({ page }) => {
    await mockApi(page, '**/chat', {
      status: 200,
      body: {
        answer: 'Your win rate this month is **62%** across 21 trades.',
        tool_calls: [{ name: 'get_summary', args: { period: 'this_month' }, status: 'ok' }],
      },
    }, 'POST');
    const requestPromise = page.waitForRequest((r) => r.url().endsWith('/chat') && r.method() === 'POST');

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await dashboard.assistant.openButton.click();
    await dashboard.assistant.ask('What is my win rate?');

    await expect(dashboard.assistant.panel).toContainText('Your win rate this month is');
    await expect(dashboard.assistant.panel).toContainText('62%');
    // The contract with the service: the question is sent as `message`.
    expect((await requestPromise).postDataJSON()).toMatchObject({ message: 'What is my win rate?' });
  });

  test('an assistant outage (HTTP 503) shows an error with a working retry', async ({ page }) => {
    let calls = 0;
    await page.route('**/chat', async (route) => {
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type' };
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      calls++;
      if (calls === 1) {
        return route.fulfill({ status: 503, headers: cors, contentType: 'application/json', body: '{}' });
      }
      return route.fulfill({
        status: 200,
        headers: cors,
        contentType: 'application/json',
        body: JSON.stringify({ answer: 'Back online: you have 21 trades.', tool_calls: [] }),
      });
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await dashboard.assistant.openButton.click();
    await dashboard.assistant.ask('How many trades?');

    await expect(dashboard.assistant.error).toBeVisible();
    await dashboard.assistant.retryButton.click();
    await expect(dashboard.assistant.panel).toContainText('Back online: you have 21 trades.');
    await expect(dashboard.assistant.error).toBeHidden();
  });

  test('a rate limit (HTTP 429) tells the user to wait', async ({ page }) => {
    await mockApi(page, '**/chat', { status: 429, body: {}, headers: { 'retry-after': '30' } }, 'POST');

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await dashboard.assistant.openButton.click();
    await dashboard.assistant.ask('Anything');

    await expect(dashboard.assistant.error).toContainText(/Too many messages/);
  });
});
