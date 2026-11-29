import { type Locator, type Page } from '@playwright/test';

export const EVENT_URL = 'https://app.orgnyse.au/1614/qa-summit-event';
export const EVENT_PATH = '/1614/qa-summit-event';

export function moneyToCents(text: string): number {
  const normalized = text.replace(/,/g, '');
  const match = normalized.match(/\$?\s*(\d+)(?:\.(\d{1,2}))?/);
  if (!match) {
    throw new Error(`Could not read a monetary amount from: "${text}"`);
  }
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

async function readOrderTotalText(page: Page): Promise<string> {
  const totalLabel = page.getByText('Total', { exact: true }).last();
  if ((await totalLabel.count()) === 0) {
    throw new Error('The checkout summary does not contain a Total label.');
  }
  return totalLabel.evaluate((element) => element.parentElement?.textContent ?? '');
}

export class EventPage {
  constructor(readonly page: Page) {}

  get eventNameHeading(): Locator {
    return this.page.getByRole('heading', { name: 'QA Summit Event', exact: true });
  }

  get eventDateAndTime(): Locator {
    return this.page.getByText(/Monday,\s*November 30\s*\/\s*6:00 PM/);
  }

  get venueHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Redgum Function Centre', exact: true });
  }

  get venueMap(): Locator {
    return this.page.locator('iframe');
  }

  get bannerImage(): Locator {
    return this.page.getByRole('img', { name: 'QA Summit Event', exact: true }).first();
  }

  get bookYourSeatButton(): Locator {
    return this.page.getByRole('button', { name: 'Book Your Seat', exact: true });
  }

  get privacyLink(): Locator {
    return this.page.getByRole('link', { name: 'Privacy Policy', exact: true });
  }

  get termsLink(): Locator {
    return this.page.getByRole('link', { name: 'Terms of Service', exact: true });
  }

  async goto(url = EVENT_URL) {
    return this.page.goto(url);
  }

  async openTicketPicker(): Promise<TicketPicker> {
    await this.bookYourSeatButton.click();
    return new TicketPicker(this.page);
  }
}

export class TicketPicker {
  constructor(private readonly page: Page) {}

  get dialog(): Locator {
    return this.page.getByRole('dialog');
  }

  get dialogTitle(): Locator {
    return this.dialog.getByText('Book your seat', { exact: true });
  }

  get proceedToCartButton(): Locator {
    return this.dialog.getByRole('button', { name: 'Proceed to Cart', exact: true });
  }

  get addButton(): Locator {
    return this.dialog.getByRole('button', { name: 'Add', exact: true });
  }

  private get visibleTicketTitles(): Locator {
    return this.dialog.locator('p.font-medium.text-customGray.text-2xl:visible');
  }

  private ticketCard(ticketName: string): Locator {
    const title = this.dialog.getByText(ticketName, { exact: true }).filter({ visible: true }).first();
    return title.locator('..').locator('..');
  }

  private quantityInput(ticketName: string): Locator {
    return this.ticketCard(ticketName).locator('input[type="number"]:visible');
  }

  private quantityButtons(ticketName: string): Locator {
    return this.quantityInput(ticketName).locator('..').getByRole('button');
  }

  async isVisible(): Promise<boolean> {
    return this.dialogTitle.isVisible();
  }

  async ticketNames(): Promise<string[]> {
    const names = (await this.visibleTicketTitles.allTextContents()).map((name) => name.trim());
    return [...new Set(names)];
  }

  async ticketPriceText(ticketName: string): Promise<string> {
    return this.ticketCard(ticketName).locator('b').first().innerText();
  }

  async ticketFeeText(ticketName: string): Promise<string> {
    const fee = this.ticketCard(ticketName).getByText(/incl\.\s*\$\d/);
    return (await fee.count()) > 0 ? fee.first().innerText() : '';
  }

  async quantity(ticketName: string): Promise<number> {
    const input = this.quantityInput(ticketName);
    if ((await input.count()) === 0) {
      return 0;
    }
    const quantity = Number(await input.first().inputValue());
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error(`Unexpected quantity for ${ticketName}: ${quantity}`);
    }
    return quantity;
  }

  async subtotalText(): Promise<string> {
    const label = this.dialog.getByText('Subtotal:', { exact: true });
    return label.evaluate((element) => element.parentElement?.textContent ?? '');
  }

  async subtotalCents(): Promise<number> {
    return moneyToCents(await this.subtotalText());
  }

  async increase(ticketName: string): Promise<void> {
    if ((await this.quantity(ticketName)) === 0) {
      await this.ticketCard(ticketName).getByRole('button', { name: 'Buy Now', exact: true }).click();
      return;
    }
    await this.quantityButtons(ticketName).last().click();
  }

  async decrease(ticketName: string): Promise<void> {
    if ((await this.quantity(ticketName)) === 0) {
      return;
    }
    await this.quantityButtons(ticketName).first().click();
  }

  async attemptDecreaseAtZero(ticketName: string): Promise<void> {
    const minusButton = this.quantityButtons(ticketName).first();
    if (await minusButton.count()) {
      await minusButton.click();
    }
  }

  async setQuantity(ticketName: string, target: number): Promise<void> {
    if (!Number.isInteger(target) || target < 0) {
      throw new Error(`Ticket quantity must be a non-negative integer: ${target}`);
    }

    let current = await this.quantity(ticketName);
    if (current === 0 && target > 0) {
      await this.ticketCard(ticketName).getByRole('button', { name: 'Buy Now', exact: true }).click();
      current = 1;
    }
    while (current < target) {
      await this.increase(ticketName);
      current = await this.quantity(ticketName);
    }
    while (current > target) {
      await this.decrease(ticketName);
      current = await this.quantity(ticketName);
    }
  }

  async plusButton(ticketName: string): Promise<Locator> {
    return this.quantityButtons(ticketName).last();
  }

  async minusButton(ticketName: string): Promise<Locator> {
    return this.quantityButtons(ticketName).first();
  }

  async isPlusEnabled(ticketName: string): Promise<boolean> {
    if ((await this.quantity(ticketName)) === 0) {
      return false;
    }
    return (await this.plusButton(ticketName)).isEnabled();
  }

  async close(): Promise<void> {
    await this.dialog.getByRole('heading', { level: 3 }).getByRole('img').click();
  }
}

export class BuyerCheckoutPage {
  constructor(readonly page: Page) {}

  get firstName(): Locator {
    return this.page.getByRole('textbox', { name: 'First Name*', exact: true });
  }

  get lastName(): Locator {
    return this.page.getByRole('textbox', { name: 'Last Name*', exact: true });
  }

  get email(): Locator {
    return this.page.getByRole('textbox', { name: 'Email Address*', exact: true });
  }

  get phone(): Locator {
    return this.page.getByRole('textbox', { name: 'Phone Number*', exact: true });
  }

  get nextButton(): Locator {
    return this.page.getByRole('button', { name: 'Next', exact: true });
  }

  get emailError(): Locator {
    return this.page.getByText(/please check.*email/i);
  }

  get phoneError(): Locator {
    return this.page.getByText(/valid Australian phone number|invalid.*phone|please check.*phone/i);
  }

  get eventSummary(): Locator {
    return this.page.getByText(/QA Summit Event\s*\|\s*30 Nov 2026\s*06:00 PM AEDT/i);
  }

  get addNewTicketButton(): Locator {
    return this.page.locator('span.cursor-pointer').filter({ hasText: /^ADD NEW$/ });
  }

  private cartTicketRow(ticketName: string): Locator {
    return this.page.getByText(ticketName, { exact: true }).filter({ visible: true }).first().locator('..');
  }

  ticketRow(ticketName: string): Locator {
    return this.cartTicketRow(ticketName);
  }

  async openAddNewTicketPicker(): Promise<TicketPicker> {
    await this.addNewTicketButton.click();
    return new TicketPicker(this.page);
  }

  async fillRegistrant(details: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  }): Promise<void> {
    await this.firstName.fill(details.firstName);
    await this.lastName.fill(details.lastName);
    await this.email.fill(details.email);
    await this.phone.fill(details.phone);
  }

  async quantities(): Promise<number[]> {
    const inputs = await this.page.locator('input[type="number"]:visible').all();
    return Promise.all(inputs.map(async (input) => Number(await input.inputValue())));
  }

  async ticketQuantity(ticketName: string): Promise<number> {
    const input = this.cartTicketRow(ticketName).getByRole('spinbutton');
    if ((await input.count()) === 0) {
      return 0;
    }
    return Number(await input.inputValue());
  }

  async ticketLineAmountCents(ticketName: string): Promise<number> {
    const amount = this.cartTicketRow(ticketName).getByText(/\$\d[\d,]*(?:\.\d{2})/).last();
    return moneyToCents(await amount.innerText());
  }

  async increaseCartTicket(ticketName: string): Promise<void> {
    await this.cartTicketRow(ticketName).getByText('+', { exact: true }).click();
  }

  async decreaseCartTicket(ticketName: string): Promise<void> {
    await this.cartTicketRow(ticketName).getByText('-', { exact: true }).click();
  }

  async deleteCartTicket(ticketName: string): Promise<void> {
    await this.cartTicketRow(ticketName).getByRole('button', { name: 'Delete', exact: true }).click();
  }

  async orderTotalCents(): Promise<number> {
    return moneyToCents(await readOrderTotalText(this.page));
  }

  async continueToPayment(): Promise<PaymentPage> {
    await this.nextButton.click();
    const keepOriginalEmail = this.page.getByRole('button', { name: 'No, use original', exact: true });
    const paymentPage = new PaymentPage(this.page);
    await keepOriginalEmail.or(paymentPage.paymentMethodHeading).waitFor({ state: 'visible' });
    if (await keepOriginalEmail.isVisible()) {
      await keepOriginalEmail.click();
    }
    await paymentPage.paymentMethodHeading.waitFor({ state: 'visible' });
    return paymentPage;
  }
}

export class PaymentPage {
  constructor(readonly page: Page) {}

  get discountCouponInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Enter discount coupon', exact: true });
  }

  get agentCouponInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Enter agent coupon', exact: true });
  }

  get applyDiscountCouponButton(): Locator {
    return this.page.getByRole('button', { name: 'Apply', exact: true }).first();
  }

  get applyAgentCouponButton(): Locator {
    return this.page.getByRole('button', { name: 'Apply', exact: true }).last();
  }

  get invalidCouponMessage(): Locator {
    return this.page.getByText('No coupon found or coupon does not exist', { exact: true });
  }

  get agentCouponWarning(): Locator {
    return this.page.getByText(/invalid or expired coupon code|request failed with status code \d+/i);
  }

  get firstName(): Locator {
    return this.page.getByRole('textbox', { name: 'First Name*', exact: true });
  }

  get lastName(): Locator {
    return this.page.getByRole('textbox', { name: 'Last Name*', exact: true });
  }

  get email(): Locator {
    return this.page.getByRole('textbox', { name: 'Email Address*', exact: true });
  }

  get phone(): Locator {
    return this.page.getByRole('textbox', { name: 'Phone Number*', exact: true });
  }

  get paymentMethodHeading(): Locator {
    return this.page.getByText('Payment Method', { exact: true });
  }

  get cardPaymentMethod(): Locator {
    return this.page.getByText('Credit/Debit Card', { exact: true });
  }

  get backButton(): Locator {
    return this.page.getByRole('button', { name: 'Back', exact: true });
  }

  private ticketRow(ticketName: string): Locator {
    return this.page.getByText(ticketName, { exact: true }).filter({ visible: true }).first().locator('..');
  }

  async ticketQuantity(ticketName: string): Promise<number> {
    const input = this.ticketRow(ticketName).getByRole('spinbutton');
    if ((await input.count()) === 0) {
      return 0;
    }
    return Number(await input.inputValue());
  }

  async orderTotalCents(): Promise<number> {
    return moneyToCents(await readOrderTotalText(this.page));
  }

  async holdTimerSeconds(): Promise<number | null> {
    const timer = this.page.getByText(/^\d{1,2}:\d{2}$/).first();
    if ((await timer.count()) === 0) {
      return null;
    }
    const text = (await timer.innerText()).trim();
    const match = text.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) {
      throw new Error(`Unexpected hold timer value: ${text}`);
    }
    return Number(match[1]) * 60 + Number(match[2]);
  }

  async returnToBuyerCheckout(): Promise<BuyerCheckoutPage> {
    await this.backButton.click();
    return new BuyerCheckoutPage(this.page);
  }
}
