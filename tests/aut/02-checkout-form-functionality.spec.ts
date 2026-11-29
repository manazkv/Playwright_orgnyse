import { expect, test } from '@playwright/test';
import { INVALID_EMAILS, INVALID_PHONES, VALID_EMAILS, VALID_PHONES } from '../data/checkout-data';
import { BuyerCheckoutPage, EventPage, PaymentPage, TicketPicker } from '../pages/orgnyse-pages';

test.describe('Orgnyse QA Summit Event Booking', () => {
  test('AUT-02 Checkout form page functionality (data-driven)', async ({ page }) => {
    test.setTimeout(90_000);

    const eventPage = new EventPage(page);
    let ticketPicker!: TicketPicker;
    let buyerPage!: BuyerCheckoutPage;

    // 1. Buy one Student Pass and open the first Checkout/Buyer stage in a fresh test context.
    await test.step('1. Buy one Student Pass and open the Buyer checkout stage', async () => {
      await eventPage.goto();
      ticketPicker = await eventPage.openTicketPicker();
      await expect(ticketPicker.dialogTitle).toBeVisible();
      await ticketPicker.setQuantity('Student Pass', 1);
      await ticketPicker.proceedToCartButton.click();
      buyerPage = new BuyerCheckoutPage(page);
      await expect(buyerPage.firstName).toBeVisible();
      await expect(buyerPage.eventSummary).toBeVisible();
    });

    // 2. Enter valid baseline names and email.
    await test.step('2. Enter valid baseline registrant details', async () => {
      await buyerPage.firstName.fill('Alex');
      await buyerPage.lastName.fill('Tester');
      await buyerPage.email.fill('alex.testerqa01@yopmail.com');
    });

    // 3. Reject every invalid phone, clearing the field between cases.
    for (const phone of INVALID_PHONES) {
      // 3. Validate invalid phone: ${phone}.
      await test.step(`3. Reject invalid phone ${phone}`, async () => {
        await buyerPage.phone.fill('0412 345 678');
        await expect(buyerPage.phoneError).toBeHidden();
        await buyerPage.phone.fill(phone);
        if (await buyerPage.phoneError.isHidden() && await buyerPage.nextButton.isEnabled()) {
          await buyerPage.nextButton.click();
        }
        const warningVisible = await buyerPage.phoneError.isVisible();
        const nextDisabled = await buyerPage.nextButton.isDisabled();
        expect(warningVisible || nextDisabled).toBe(true);
        await expect(buyerPage.eventSummary).toBeVisible();
        await buyerPage.phone.fill('');
      });
    }

    // 4. Accept each valid phone format, ending with the primary test phone.
    for (const phone of VALID_PHONES) {
      // 4. Validate valid phone: ${phone}.
      await test.step(`4. Accept valid phone ${phone}`, async () => {
        await buyerPage.phone.fill(phone);
        await expect(buyerPage.phoneError).toBeHidden();
      });
    }
    await buyerPage.phone.fill('0412 345 678');

    // 5. Reject every invalid email, clearing each value and keeping the Buyer stage active.
    for (const email of INVALID_EMAILS) {
      // 5. Validate invalid email: ${email}.
      await test.step(`5. Reject invalid email ${email}`, async () => {
        await buyerPage.email.fill(email);
        if (await buyerPage.nextButton.isEnabled()) {
          await buyerPage.nextButton.click();
        }
        await expect.poll(async () =>
          (await buyerPage.emailError.isVisible()) || (await buyerPage.nextButton.isDisabled()),
        ).toBe(true);
        await expect(buyerPage.eventSummary).toBeVisible();
        await expect(buyerPage.email).toHaveValue(email);
        if (await buyerPage.emailError.isVisible()) {
          await expect(buyerPage.emailError).toBeHidden({ timeout: 15_000 });
        }
        await buyerPage.email.fill('');
      });
    }

    // 6. Accept valid email formats, finishing with the specified yOPmail address.
    for (const email of VALID_EMAILS) {
      // 6. Validate valid email: ${email}.
      await test.step(`6. Accept valid email ${email}`, async () => {
        await buyerPage.email.fill(email);
        await expect(buyerPage.emailError).toBeHidden();
      });
    }
    await buyerPage.email.fill('alex.testerqa01@yopmail.com');

    let paymentPage!: PaymentPage;
    // 7. Continue with valid buyer fields and retain the original email if prompted.
    await test.step('7. Continue to the later Checkout stage without entering payment details', async () => {
      await expect(buyerPage.nextButton).toBeEnabled();
      paymentPage = await buyerPage.continueToPayment();
      await expect(paymentPage.paymentMethodHeading).toBeVisible();
    });

    // 8. Return to the first Checkout stage and add one General Admission ticket.
    await test.step('8. Add one General Admission ticket from ADD NEW', async () => {
      buyerPage = await paymentPage.returnToBuyerCheckout();
      const addTicketPicker = await buyerPage.openAddNewTicketPicker();
      await addTicketPicker.setQuantity('General Admission', 1);
      await addTicketPicker.addButton.click();
      await expect(addTicketPicker.dialogTitle).toBeHidden();
      await expect(buyerPage.ticketRow('General Admission')).toBeVisible();
      expect(await buyerPage.ticketQuantity('General Admission')).toBe(1);
    });

    // 9. Verify cart quantity/amount updates for plus and minus, then delete the added ticket.
    await test.step('9. Change the added ticket quantity and delete it', async () => {
      const oneTicketAmount = await buyerPage.ticketLineAmountCents('General Admission');
      const totalBeforeIncrease = await buyerPage.orderTotalCents();
      await buyerPage.increaseCartTicket('General Admission');
      expect(await buyerPage.ticketQuantity('General Admission')).toBe(2);
      expect(await buyerPage.ticketLineAmountCents('General Admission')).toBeGreaterThan(oneTicketAmount);
      expect(await buyerPage.orderTotalCents()).toBeGreaterThan(totalBeforeIncrease);

      await buyerPage.decreaseCartTicket('General Admission');
      expect(await buyerPage.ticketQuantity('General Admission')).toBe(1);
      expect(await buyerPage.ticketLineAmountCents('General Admission')).toBe(oneTicketAmount);

      const totalBeforeDelete = await buyerPage.orderTotalCents();
      await buyerPage.deleteCartTicket('General Admission');
      await expect(buyerPage.ticketRow('General Admission')).toHaveCount(0);
      expect(await buyerPage.orderTotalCents()).toBeLessThan(totalBeforeDelete);
    });

    // 10. Playwright disposes the isolated test context when this test ends; no payment is submitted.
    await test.step('10. Finish without payment', async () => {
      await expect(buyerPage.firstName).toBeVisible();
    });
  });
});
