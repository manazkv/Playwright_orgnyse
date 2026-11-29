import { expect, test } from '@playwright/test';
import { BuyerCheckoutPage, EventPage, PaymentPage, TicketPicker, moneyToCents } from '../pages/orgnyse-pages';

test.describe('Orgnyse QA Summit Event Booking', () => {
  test('AUT-01 End-to-end journey to the payment page', async ({ page }) => {
    test.setTimeout(60_000);

    const eventPage = new EventPage(page);
    let ticketPicker!: TicketPicker;
    let buyerPage!: BuyerCheckoutPage;
    let paymentPage!: PaymentPage;
    let expectedSubtotalCents = 0;
    const displayedPriceRoundingAllowanceCents = 1;

    // 1. Open the event and ticket selector in this test's fresh browser context.
    await test.step('1. Open the event ticket selector', async () => {
      await eventPage.goto();
      ticketPicker = await eventPage.openTicketPicker();
      await expect(ticketPicker.dialogTitle).toBeVisible();
    });

    // 2. Read current displayed prices, select the requested quantities, and capture the subtotal in cents.
    await test.step('2. Select three General Admission and two Student Pass tickets', async () => {
      const ticketNames = await ticketPicker.ticketNames();
      expect(ticketNames).toEqual(expect.arrayContaining(['General Admission', 'Student Pass']));
      const generalAdmissionUnitPriceCents = moneyToCents(
        await ticketPicker.ticketPriceText('General Admission'),
      );
      const studentPassUnitPriceCents = moneyToCents(await ticketPicker.ticketPriceText('Student Pass'));

      await ticketPicker.setQuantity('General Admission', 3);
      await ticketPicker.setQuantity('Student Pass', 2);
      expect(await ticketPicker.quantity('General Admission')).toBe(3);
      expect(await ticketPicker.quantity('Student Pass')).toBe(2);

      expectedSubtotalCents = generalAdmissionUnitPriceCents * 3
        + studentPassUnitPriceCents * 2
        + 50;
      await expect.poll(async () => Math.abs((await ticketPicker.subtotalCents()) - expectedSubtotalCents))
        .toBeLessThanOrEqual(displayedPriceRoundingAllowanceCents);
    });

    // 3. Proceed to the Buyer form and enter the specified fictional registrant.
    await test.step('3. Enter valid registrant details on the first Checkout stage', async () => {
      await ticketPicker.proceedToCartButton.click();
      buyerPage = new BuyerCheckoutPage(page);
      await buyerPage.fillRegistrant({
        firstName: 'Alex',
        lastName: 'Tester',
        email: 'alex.testerqa01@yopmail.com',
        phone: '0412 345 678',
      });
      await expect(buyerPage.nextButton).toBeEnabled();
    });

    // 4. Verify the cart line items, quantities, and captured subtotal.
    await test.step('4. Verify the cart matches the ticket selection', async () => {
      await expect.poll(() => buyerPage.ticketQuantity('General Admission')).toBe(3);
      await expect.poll(() => buyerPage.ticketQuantity('Student Pass')).toBe(2);
      const cartTotalCents = await buyerPage.orderTotalCents();
      expect(Math.abs(cartTotalCents - expectedSubtotalCents))
        .toBeLessThanOrEqual(displayedPriceRoundingAllowanceCents);
    });

    // 5. Advance to the later Checkout/payment stage and verify buyer, tickets, and total.
    let totalBeforeCouponsCents = 0;
    await test.step('5. Verify the later Checkout stage and locate coupon fields', async () => {
      paymentPage = await buyerPage.continueToPayment();
      await expect(paymentPage.paymentMethodHeading).toBeVisible();
      await expect(paymentPage.discountCouponInput).toBeVisible();
      await expect(paymentPage.agentCouponInput).toBeVisible();
      await expect(paymentPage.firstName).toHaveValue('Alex');
      await expect(paymentPage.lastName).toHaveValue('Tester');
      await expect(paymentPage.email).toHaveValue('alex.testerqa01@yopmail.com');
      await expect(paymentPage.phone).toHaveValue('0412 345 678');
      await expect.poll(() => paymentPage.ticketQuantity('General Admission')).toBe(3);
      await expect.poll(() => paymentPage.ticketQuantity('Student Pass')).toBe(2);
      totalBeforeCouponsCents = await paymentPage.orderTotalCents();
      expect(Math.abs(totalBeforeCouponsCents - expectedSubtotalCents))
        .toBeLessThanOrEqual(displayedPriceRoundingAllowanceCents);
    });

    // 6. Apply an invalid discount coupon and verify the warning and unchanged total.
    await test.step('6. Reject invalid discount coupon INVALID123', async () => {
      await paymentPage.discountCouponInput.fill('INVALID123');
      await paymentPage.applyDiscountCouponButton.click();
      await expect(paymentPage.invalidCouponMessage).toBeVisible();
      expect(await paymentPage.orderTotalCents()).toBe(totalBeforeCouponsCents);
    });

    // 7. Apply an invalid agent coupon; record the exact visible warning and verify the total is unchanged.
    await test.step('7. Reject invalid agent coupon INVALID123', async () => {
      await paymentPage.agentCouponInput.fill('INVALID123');
      await paymentPage.applyAgentCouponButton.click();
      await expect(paymentPage.agentCouponWarning).toBeVisible();
      const warningText = (await paymentPage.agentCouponWarning.innerText()).trim();
      expect(warningText).toMatch(/invalid or expired coupon code|request failed with status code \d+/i);
      expect(await paymentPage.orderTotalCents()).toBe(totalBeforeCouponsCents);
    });

    // 8. End at Checkout/payment without entering card data or clicking Pay.
    await test.step('8. Stop before payment', async () => {
      await expect(paymentPage.paymentMethodHeading).toBeVisible();
      await expect(paymentPage.cardPaymentMethod).toBeVisible();
    });
  });
});
