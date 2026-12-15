import type { Locator, Page } from '@playwright/test';

/**
 * Teaching note (Page Object Model): a page object hides HOW we find things behind WHAT a user does.
 * Tests then read like English (`auth.signIn(email, pw)`), and if the markup changes only this file changes.
 * Locators are defined once as properties; Playwright evaluates them lazily, so they're never stale.
 */
export class AuthPage {
  readonly heading: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly password: Locator;
  readonly signInButton: Locator;
  readonly registerButton: Locator;
  readonly switchToRegister: Locator;
  readonly switchToSignIn: Locator;
  readonly demoLink: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'AlphaTracker' });
    this.firstName = page.getByLabel('First Name');
    this.lastName = page.getByLabel('Last Name');
    this.email = page.getByLabel('Email Address');
    this.password = page.getByLabel('Password');
    this.signInButton = page.getByRole('button', { name: 'Sign In', exact: true });
    this.registerButton = page.getByRole('button', { name: 'Register Account' });
    this.switchToRegister = page.getByRole('button', { name: /Don't have an account/ });
    this.switchToSignIn = page.getByRole('button', { name: /Already have an account/ });
    this.demoLink = page.getByRole('link', { name: 'Try the demo' });
    this.error = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/login');
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.signInButton.click();
  }

  async register(firstName: string, lastName: string, email: string, password: string) {
    await this.switchToRegister.click();
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.email.fill(email);
    await this.password.fill(password);
    await this.registerButton.click();
  }
}
