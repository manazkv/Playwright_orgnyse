# Automation Test Plan: Orgnyse Event Booking Page (Playwright + TypeScript)

**Prepared by:** Manas K V  |  **Version:** 1.1  |  **Date:** 28 November 2026  |  **Deliverable 5 of 6** **Application under test:** https://app.orgnyse.au/1614/qa-summit-event **GitHub repository:** \<paste GitHub repository link here> **Execution report / screenshots:** \<paste link or file name of the Playwright HTML report here>

## 1. Overview

This document lists the three scenarios chosen for automation on the Orgnyse event booking page, the tools used, and why each scenario was selected. The tests are written in Playwright with TypeScript and were produced with the Playwright AI agents (planner, generator and healer). The full source code is in the GitHub repository linked above.

The three scenarios each cover a different area: the end-to-end journey up to the payment page, the checkout form, and ticket selection with price calculation. The assessment asks for quality, reliability and maintainability rather than quantity, so a small set of stable, repeatable tests was preferred. None of them needs a payment or a valid coupon code. They follow the assessment guidelines: only the test event, fictional data, no payments and a low request volume.

## 2. Tools Used

- **Playwright Test** (@playwright/test) with **TypeScript**: test runner and browser automation. The AI agents need Playwright 1.56 or newer.
- **Playwright AI agents**: planner (explores the app and writes a Markdown test plan), generator (turns the plan into tests) and healer (runs failing tests and repairs them).
- **Visual Studio Code** (1.105 or newer) with an AI chat provider, where the agents are run.
- **Node.js and npm**, **Git and GitHub** for the code.
- **Browsers:** \<list the projects in your playwright.config.ts, for example Chromium, Firefox, WebKit>.
- **Playwright HTML report and trace viewer** for results and debugging.

## 3. Setup and Use of the AI Agents

The framework was set up with two commands:

```
npm init playwright@latest
npx playwright init-agents --loop=vscode
```

In VS Code the planner explored the live page and wrote a plan into the specs folder, the generator created the test files from that plan, and the healer repaired the failing tests. The generated code was reviewed and run by the tester.

## 4. Why These Three Scenarios Were Selected

Scenarios were chosen for business risk, repeatability on every release, independence from unavailable data (valid coupon codes, payments and emails), stability, and a low number of requests. Each scenario checks a different thing, so a failure points to one cause: detailed price arithmetic is checked in AUT-03, form rules in AUT-02, and consistency of the data across the whole journey in AUT-01.

- **AUT-01 End-to-end journey to the payment page:** the most valuable regression test. It proves that the whole flow works, that the subtotal and the entered registrant details stay correct from ticket selection to the payment page, and that invalid discount and agent coupons are rejected with a warning, all without paying.
- **AUT-02 Checkout form page functionality:** about 40 percent of the manual cases were field validation. One data-driven test replaces dozens of repeated manual entries for phone and email, and it also protects the cart controls (add, plus, minus and delete).
- **AUT-03 Ticket selection page validation:** pricing is the highest-risk logic and is exact arithmetic, which suits automated assertions. The test checks the subtotal and fee as tickets are added, the maximum count of each ticket, and the return to zero.

**Not automated:** event page content, metadata and URL handling (404, redirects, HTTPS) stay in the manual suite because they carry lower risk and no interaction logic. Coupon success and payment outcomes are not automated (no codes, no payments allowed). Visual alignment and keyboard focus visibility need human judgement. Areas with known defects (map marker, name character rules) are not automated because they would only encode uncertain behaviour.

## 5. Automation Test Cases

Every test runs in a fresh browser context, because the page keeps cart state between visits. Prices, ticket names and the quantity limit are read from the page instead of being hard-coded, and money is compared in whole cents. The subtotal rule used in every test is: subtotal = sum of (unit price multiplied by quantity) plus the additional transaction fee of $0.50 shown by the page. Whether the fee is charged once per order or per ticket must be observed on the first run and then asserted consistently (see open question in section 8). Use role, label and text locators and web-first assertions, never fixed sleeps. No test makes a payment (it is not allowed and no payment data is available), so any journey that would need payment ends when the payment page is reached.

### AUT-01: End-to-end journey to the payment page

- **Suggested file:** tests/aut-01-end-to-end-journey-to-payment.spec.ts
- **Manual test cases covered:** TC\_E2E\_001, TC\_E2E\_003, TC\_PRC\_006, TC\_PRC\_010, TC\_REG\_016, TC\_PAY\_001, TC\_PAY\_002, TC\_PAY\_005
- **Test data:** tickets General Admission count 3 and Student Pass count 2; registrant Alex, Tester, alex.testerqa01@yopmail.com, 0412 345 678; invalid discount coupon INVALID123; invalid agent coupon INVALID123

1. Go to https://app.orgnyse.au/1614/qa-summit-event and click Book your seat.
2. In the ticket selection modal, click Buy now for the two ticket types and set the count to 3 for General Admission and 2 for Student Pass. Read both unit prices and the subtotal shown, and store the subtotal in cents as the expected subtotal.
3. Click Proceed to Cart, then fill in the registrant details (first name, last name, email address and phone number).
4. Assert the subtotal shown on this page equals the stored subtotal from the ticket selection page, and that the line items and quantities match what was chosen.
5. Click Next. On the next page assert the total cost equals the stored total, and that the first name, last name, email address and phone number shown are exactly the values entered in step 3.
6. Type the invalid discount coupon INVALID123 and click Apply. Assert a warning message is shown (the manual run showed No coupon found or coupon does not exist) and that the total is unchanged.
7. Type the invalid agent coupon INVALID123 and click Apply. Assert a warning message is shown and the total is unchanged. Record the exact wording of both messages in the test.
8. Stop. Never enter card details or click Pay.

**Notes for the planner:** the exact page where the coupon fields appear is not fixed in the steps above (the manual run showed them on the cart page), so the planner must discover where the discount and agent coupon fields are and apply them there. If either coupon field is only available before registrant details, move steps 6 and 7 to that page without changing the assertions.

### AUT-02: Checkout form page functionality (data-driven)

- **Suggested file:** tests/aut-02-checkout-form-functionality.spec.ts
- **Manual test cases covered:** TC\_REG\_002 to TC\_REG\_007, TC\_VAL\_006 to TC\_VAL\_019 (email), TC\_VAL\_020 to TC\_VAL\_027 (phone)
- **Precondition:** Student Pass is bought with a count of 1. Fields are First Name, Last Name, Email Address and Phone Number.
- **Valid registrant:** Alex, Tester, alex.testerqa01@yopmail.com, 0412 345 678
- **Valid emails:** alex.tester@example.com, alex.tester+qa01@example.com, alex@mail.sub.example.com.au, ALEX.TESTER@EXAMPLE.COM
- **Invalid emails:** alex.example.com, alex@, @example.com, alex@example, alex@@example.com, alex..tester@example.com, \<script>@example.com
- **Valid phones:** 0412 345 678, 0412345678, +61 412 345 678, (02) 9999 9999
- **Invalid phones:** 0412 345, 0412 345 678 9012, abcd efgh ij, 0412!345@678

1. Go to https://app.orgnyse.au/1614/qa-summit-event and click Book your seat.
2. Buy one Student Pass ticket and click Proceed to Cart.
3. Enter the valid first name and last name.
4. **Invalid phone:** for each invalid phone, enter it and assert a warning is shown or Next is disabled. Clear the field between values.
5. **Valid phone:** for each valid phone, enter it and assert no phone warning is shown. Finish with 0412 345 678.
6. **Invalid email:** with the valid phone in place, enter each invalid email and try to click Next. For each, assert the warning (the manual run showed please check the email) is visible, or that Next is disabled, and that the page does not move forward. Clear the field between values.
7. **Valid email:** for each valid email, enter it and assert no email warning is shown. Finish with alex.testerqa01@yopmail.com.
8. With all four fields valid, click Next and assert the page moves to the next step.
9. **Add ticket:** click Add, set the count to 1 for the ticket shown there, and click Add. Assert the item appears with a count of 1.
10. **Plus and minus:** click + and assert the count increases by one. Click - and assert the count decreases by one. Assert the displayed amount updates in line with the count.
11. **Delete:** click the delete button and assert the item is removed and the amount updates. Do not leave the cart in an unexpected state for later steps.

**Notes for the planner:** the steps after Next (Add, the count, plus, minus and delete) must be performed where the Add control appears. The planner must discover whether that is the cart page or the page after Next, and the location must be recorded in the plan. Do not assert that digits or symbols in names are rejected (the rule is unconfirmed and logged as DEF-005). Keep the data arrays in a separate data file and generate one test.step per value.

### AUT-03: Ticket selection page validation

- **Suggested file:** tests/aut-03-ticket-selection-validation.spec.ts
- **Manual test cases covered:** TC\_TKT\_003 to TC\_TKT\_012, TC\_TKT\_014, TC\_PRC\_001, TC\_PRC\_002, TC\_PRC\_005
- **Test data:** none hard-coded; the two ticket types (General Admission and Student Pass), their unit prices and the transaction fee are read from the page.

1. Go to https://app.orgnyse.au/1614/qa-summit-event and click Book your seat. Assert the modal shows a $0.00 subtotal and no tickets selected.
2. Read the name and unit price of both tickets.
3. **Subtotal while adding:** add General Admission one at a time to a count of 3, asserting after each click that the subtotal equals unit price multiplied by count plus the $0.50 transaction fee. Then add Student Pass one at a time to a count of 2, asserting after each click that the subtotal equals the sum of both lines plus the $0.50 transaction fee, with the fee not double-counted.
4. **Maximum count:** for General Admission click + repeatedly until the control is disabled or a limit message appears (hard cap of 20 clicks). Record the maximum, then assert the count and subtotal at that limit and that one more click changes nothing. Repeat for Student Pass, keeping the General Admission count at its maximum, and assert the subtotal equals both maximum lines plus the transaction fee.
5. **Back to zero:** click - on both tickets until each count is 0. Assert the subtotal returns to $0.00 and that clicking - once more keeps the count at 0.

**Notes for the planner:** wait for the subtotal text to update with web-first assertions, never read it straight after a click. Never assume the maximum quantity, as step 4 discovers it. Do not leave the modal open between tests.

## 6. How to Run the Tests

```
# Run all tests (headless, non-interactive)
npx playwright test

# Run one file
npx playwright test tests/aut/01-end-to-end-journey-to-payment.spec.ts
npx playwright test tests/aut/02-checkout-form-functionality.spec.ts
npx playwright test tests/aut/03-ticket-selection-validation.spec.ts


# Run in a specific browser (project names are in playwright.config.ts)
npx playwright test --project="Google Chrome"
npx playwright test --project="firefox"
npx playwright test --project="Microsoft Edge"

# Watch the browser (headed)
npx playwright test --headed

# Interactive UI mode
npx playwright test --ui

# Step through with the Inspector
npx playwright test tests/aut/01-end-to-end-journey-to-payment.spec.ts --debug

# Open the HTML report, or re-run only failures
npx playwright show-report
npx playwright test --last-failed
```

## 7. Execution Results

**Run details:** 29 November 2026; Playwright Test 1.65.1; Node.js version not recorded; Windows. Each AUT scenario was run individually in all three configured browser projects.

- **AUT-01:** Pass in Google Chrome (13.2s), Microsoft Edge (14.2s) and Firefox (16.4s).
- **AUT-02:** Pass in Google Chrome (about 1 minute), Microsoft Edge (about 1 minute) and Firefox (about 1.1 minutes).
- **AUT-03:** Pass in Google Chrome (about 2.6 minutes), Microsoft Edge (10.3s) and Firefox (22.3s).
- **Overall:** Final individual AUT runs: 9 passed, 0 failed. The combined run was not clean: it reported 5 passed and 7 failed while launching 6 workers, with timeouts and shared event-inventory contention. The test runner used 6 workers despite the configuration's `workers: 1`; therefore the combined run is not reported as a pass.
- **Healer changes:** Updated the ticket-picker visibility and close locators, handled non-breaking spaces in the checkout summary, synchronized cart and payment-stage assertions, made invalid-email validation resilient to persistent warning toasts, increased timeouts for the longer scenarios, and configured one worker to avoid concurrent access to the live event inventory.

## 8. Open Points to Confirm

- **Transaction fee rule:** the fee of $0.50 is added to the subtotal. Confirm whether it is charged once per order or once per ticket, and record the rule observed in the first run.
- **Agent coupon warning text:** the wording shown for an invalid agent coupon is recorded from the first run and then asserted.
- **Add control in AUT-02:** confirm on which page the Add, plus, minus and delete controls appear.

## 9. Guidelines and AI Disclosure

- Only the provided test event is used, with fictional data. No payment is made, there is no load testing, and tests run with a single worker.
- An AI assistant (Claude) was used to select and write the scenarios from the manual test results. The Playwright AI agents were used to generate and repair the tests. \<Confirm which files were generated by the agents and which you edited by hand.> All code was reviewed and executed by the tester, who can explain every locator, assertion and healer change.
