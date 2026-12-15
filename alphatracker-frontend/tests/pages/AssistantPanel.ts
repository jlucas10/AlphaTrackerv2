import type { Locator, Page } from '@playwright/test';

/** The slide-in AI assistant chat. Its `/chat` call is mocked in tests (no Gemini, no cost, deterministic). */
export class AssistantPanel {
  readonly openButton: Locator;
  readonly panel: Locator;
  readonly input: Locator;
  readonly sendButton: Locator;
  readonly error: Locator;
  readonly retryButton: Locator;

  constructor(private readonly page: Page) {
    this.openButton = page.getByRole('button', { name: /Ask the assistant/ });
    this.panel = page.getByRole('dialog', { name: 'Trade assistant' });
    this.input = this.panel.getByRole('textbox', { name: 'Message the assistant' });
    this.sendButton = this.panel.getByRole('button', { name: 'Send' });
    this.error = this.panel.getByRole('alert');
    this.retryButton = this.panel.getByRole('button', { name: 'Try again' });
  }

  async ask(question: string) {
    await this.input.fill(question);
    await this.sendButton.click();
  }
}
