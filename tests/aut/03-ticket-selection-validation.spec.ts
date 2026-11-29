import { expect, test } from '@playwright/test';
import { EventPage, TicketPicker, moneyToCents } from '../pages/orgnyse-pages';

test.describe('Orgnyse QA Summit Event Booking', () => {
  test('AUT-03 Ticket selection page validation', async ({ page }) => {
    test.setTimeout(180_000);

    const eventPage = new EventPage(page);
    let ticketPicker!: TicketPicker;
    let generalAdmissionPriceCents = 0;
    let studentPassPriceCents = 0;

    const assertSubtotalForCurrentSelection = async () => {
      const generalAdmissionQuantity = await ticketPicker.quantity('General Admission');
      const studentPassQuantity = await ticketPicker.quantity('Student Pass');
      const selectedCount = generalAdmissionQuantity + studentPassQuantity;
      const expectedCents = selectedCount === 0
        ? 0
        : generalAdmissionPriceCents * generalAdmissionQuantity
          + studentPassPriceCents * studentPassQuantity
          + 50;
      const studentDisplayRoundingAllowance = Math.ceil(studentPassQuantity / 2);

      await expect.poll(async () => Math.abs((await ticketPicker.subtotalCents()) - expectedCents))
        .toBeLessThanOrEqual(studentDisplayRoundingAllowance);
    };

    // 1. Open a fresh event session and verify an empty ticket selector.
    await test.step('1. Open the empty ticket selector', async () => {
      await eventPage.goto();
      ticketPicker = await eventPage.openTicketPicker();
      await expect(ticketPicker.dialogTitle).toBeVisible();
      expect(await ticketPicker.subtotalCents()).toBe(0);
      expect(await ticketPicker.quantity('General Admission')).toBe(0);
      expect(await ticketPicker.quantity('Student Pass')).toBe(0);
    });

    // 2. Read current prices and compute with integer cents; allow only Student Pass display rounding.
    await test.step('2. Read ticket names and current unit prices', async () => {
      const names = await ticketPicker.ticketNames();
      expect(names).toEqual(expect.arrayContaining(['General Admission', 'Student Pass']));
      generalAdmissionPriceCents = moneyToCents(await ticketPicker.ticketPriceText('General Admission'));
      studentPassPriceCents = moneyToCents(await ticketPicker.ticketPriceText('Student Pass'));
      expect(generalAdmissionPriceCents).toBeGreaterThan(0);
      expect(studentPassPriceCents).toBeGreaterThan(0);
    });

    // 3. Add General Admission one at a time to three and verify each subtotal.
    for (const expectedQuantity of [1, 2, 3]) {
      // 3. Set General Admission quantity to ${expectedQuantity}.
      await test.step(`3. Set General Admission quantity to ${expectedQuantity}`, async () => {
        await ticketPicker.increase('General Admission');
        await expect.poll(() => ticketPicker.quantity('General Admission')).toBe(expectedQuantity);
        await assertSubtotalForCurrentSelection();
      });
    }

    // 4. Add Student Pass one at a time to two and verify the combined subtotal after each click.
    for (const expectedQuantity of [1, 2]) {
      // 4. Set Student Pass quantity to ${expectedQuantity}.
      await test.step(`4. Set Student Pass quantity to ${expectedQuantity}`, async () => {
        await ticketPicker.increase('Student Pass');
        await expect.poll(() => ticketPicker.quantity('Student Pass')).toBe(expectedQuantity);
        await assertSubtotalForCurrentSelection();
      });
    }

    // 5. Discover the General Admission maximum with a strict cap of 20 increment attempts.
    let generalAdmissionAttempts = 0;
    let generalAdmissionBoundaryAttempted = false;
    // 5. Increase General Admission until its limit is reached, never exceeding 20 attempts.
    await test.step('5. Discover the General Admission maximum', async () => {
      while (generalAdmissionAttempts < 20 && await ticketPicker.isPlusEnabled('General Admission')) {
        const previousQuantity = await ticketPicker.quantity('General Admission');
        await ticketPicker.increase('General Admission');
        generalAdmissionAttempts += 1;
        const currentQuantity = await ticketPicker.quantity('General Admission');
        if (currentQuantity === previousQuantity) {
          generalAdmissionBoundaryAttempted = true;
          break;
        }
        expect(currentQuantity).toBe(previousQuantity + 1);
        await assertSubtotalForCurrentSelection();
      }

      const generalAdmissionMaximum = await ticketPicker.quantity('General Admission');
      expect(generalAdmissionAttempts).toBeLessThanOrEqual(20);
      expect(generalAdmissionMaximum).toBeGreaterThan(0);
      expect(generalAdmissionMaximum).toBeLessThanOrEqual(20);
      if (!generalAdmissionBoundaryAttempted && await ticketPicker.isPlusEnabled('General Admission')) {
        await ticketPicker.increase('General Admission');
        expect(await ticketPicker.quantity('General Admission')).toBe(generalAdmissionMaximum);
      }
      await assertSubtotalForCurrentSelection();
    });

    // 6. Keep General Admission at its maximum and discover the Student Pass maximum.
    let studentPassAttempts = 0;
    let studentPassBoundaryAttempted = false;
    // 6. Increase Student Pass until its limit is reached, never exceeding 20 attempts.
    await test.step('6. Discover the Student Pass maximum while retaining General Admission maximum', async () => {
      const generalAdmissionMaximum = await ticketPicker.quantity('General Admission');
      while (studentPassAttempts < 20 && await ticketPicker.isPlusEnabled('Student Pass')) {
        const previousQuantity = await ticketPicker.quantity('Student Pass');
        await ticketPicker.increase('Student Pass');
        studentPassAttempts += 1;
        const currentQuantity = await ticketPicker.quantity('Student Pass');
        if (currentQuantity === previousQuantity) {
          studentPassBoundaryAttempted = true;
          break;
        }
        expect(currentQuantity).toBe(previousQuantity + 1);
        expect(await ticketPicker.quantity('General Admission')).toBe(generalAdmissionMaximum);
        await assertSubtotalForCurrentSelection();
      }

      const studentPassMaximum = await ticketPicker.quantity('Student Pass');
      expect(studentPassAttempts).toBeLessThanOrEqual(20);
      expect(studentPassMaximum).toBeGreaterThan(0);
      expect(studentPassMaximum).toBeLessThanOrEqual(20);
      if (!studentPassBoundaryAttempted && await ticketPicker.isPlusEnabled('Student Pass')) {
        await ticketPicker.increase('Student Pass');
        expect(await ticketPicker.quantity('Student Pass')).toBe(studentPassMaximum);
      }
      expect(await ticketPicker.quantity('General Admission')).toBe(generalAdmissionMaximum);
      await assertSubtotalForCurrentSelection();
    });

    // 7. Decrease each ticket to zero, assert every subtotal update, and verify another decrement is a no-op.
    await test.step('7. Return both ticket quantities to zero', async () => {
      for (const ticketName of ['General Admission', 'Student Pass']) {
        while (await ticketPicker.quantity(ticketName) > 0) {
          const previousQuantity = await ticketPicker.quantity(ticketName);
          await ticketPicker.decrease(ticketName);
          await expect.poll(() => ticketPicker.quantity(ticketName)).toBe(previousQuantity - 1);
          await assertSubtotalForCurrentSelection();
        }
        await ticketPicker.attemptDecreaseAtZero(ticketName);
        expect(await ticketPicker.quantity(ticketName)).toBe(0);
      }
      expect(await ticketPicker.subtotalCents()).toBe(0);
    });

    // 8. Close the ticket selector and end with no tickets selected.
    await test.step('8. Close the empty ticket selector', async () => {
      await ticketPicker.close();
      await expect(ticketPicker.dialogTitle).toBeHidden();
    });
  });
});
