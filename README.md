# Orgnyse Event Booking Page: Playwright Automation

Automated regression tests for the public event booking page of the **QA Summit Event**, written for the Orgnyse Software QA Engineer Practical Assessment.

- **Application under test:** https://app.orgnyse.au/1614/qa-summit-event
- **Stack:** Playwright Test + TypeScript
- **Browsers:** Google Chrome, Microsoft Edge, Firefox (three Playwright projects)
- **Author:** Manas K V

> The tests follow the assessment guidelines: only the provided test event is used, all data is fictional, **no payment is ever made**, and requests are kept to a low volume (one worker, no load testing).

## Latest result

| | |
| --- | --- |
| Run date | 29 November 2026 |
| Playwright | 1.65.1 |
| Platform | Windows |
| Executions | 3 scenarios x 3 browsers = 9 |
| Result | **9 passed, 0 failed, 0 flaky, 0 skipped** |
| Duration | 5.0 minutes (one worker) |

## What is automated

Three scenarios were chosen for business risk, repeatability on every release and independence from data that is not available (valid coupon codes, payments, emails). Each one checks a different area, so a failure points to one cause.

| ID | Spec file | Scenario | Why it was automated |
| --- | --- | --- | --- |
| AUT-01 | `tests/aut/01-end-to-end-journey-to-payment.spec.ts` | End-to-end journey to the payment page. Buys 3 General Admission and 2 Student Pass tickets, fills in registrant details, checks that the subtotal, line items and entered details stay correct at every step, and checks that an invalid discount coupon and an invalid agent coupon are rejected. | The most valuable regression test. It proves the whole flow and data consistency without paying. |
| AUT-02 | `tests/aut/02-checkout-form-functionality.spec.ts` | Checkout form, data-driven. Valid and invalid email and phone values, then the Add, plus, minus and delete cart controls. | Field validation was about 40% of the manual cases. One data-driven test replaces dozens of repeated manual entries. |
| AUT-03 | `tests/aut/03-ticket-selection-validation.spec.ts` | Ticket selection. Subtotal and fee while adding tickets, the maximum count per ticket type, and the return to zero. | Pricing is the highest-risk logic and is exact arithmetic, which suits automated assertions. |

**Deliberately not automated:** event page content and URL handling (low risk, no interaction logic), coupon success and payment outcomes (no codes, no payments allowed), visual alignment and keyboard focus (need human judgement), and areas with open defects such as the map marker and name character rules (the tests would only encode uncertain behaviour).

### Design decisions

- **Fresh browser context per test.** The page keeps cart state between visits (see DEF-001), so tests must not share state.
- **Nothing hard-coded that the page can tell us.** Ticket names, unit prices, the fee and the maximum quantity are read from the page.
- **Money is compared in whole cents** to avoid floating-point errors.
- **Role, label and text locators with web-first assertions.** No fixed sleeps.
- **One worker.** All tests share one live event inventory, so parallel runs cause timeouts and false failures.
- **Test data lives apart from test logic.** Email and phone values are arrays that generate one `test.step` per value in AUT-02.
- **The journey stops at the payment page.** No test enters card details or clicks Pay.

## Prerequisites

- Node.js (a current LTS release; the Node version used for the recorded run was not captured) and npm
- Git
- Windows, macOS or Linux
- Microsoft Edge and Google Chrome installed, if you want to run those two projects (they use the installed browsers; Firefox is downloaded by Playwright)
- Internet access to `app.orgnyse.au`

## Setup

```bash
git clone https://github.com/manazkv/Playwright_orgnyse.git
cd Playwright_orgnyse
npm install
npx playwright install
```

## Running the tests

Project names are defined in `playwright.config.ts`: `Google Chrome`, `Microsoft Edge` and `firefox`.

```bash
# Run everything (headless)
npx playwright test

# Run one spec file
npx playwright test tests/aut/01-end-to-end-journey-to-payment.spec.ts
npx playwright test tests/aut/02-checkout-form-functionality.spec.ts
npx playwright test tests/aut/03-ticket-selection-validation.spec.ts

# Run in one browser
npx playwright test --project="Google Chrome"
npx playwright test --project="Microsoft Edge"
npx playwright test --project="firefox"

# Watch the browser
npx playwright test --headed

# Interactive UI mode
npx playwright test --ui

# Step through with the Inspector
npx playwright test tests/aut/01-end-to-end-journey-to-payment.spec.ts --debug

# Open the HTML report
npx playwright show-report

# Re-run only the tests that failed last time
npx playwright test --last-failed
```

## Project layout

```
.
├── playwright.config.ts        # Projects (Chrome, Edge, Firefox), timeouts, workers: 1
├── tests/
│   └── aut/
│       ├── 01-end-to-end-journey-to-payment.spec.ts
│       ├── 02-checkout-form-functionality.spec.ts
│       └── 03-ticket-selection-validation.spec.ts
├── specs/                      # Markdown test plans written by the Playwright planner agent
└── playwright-report/          # Generated HTML report (not committed)
```

## Traceability to manual testing

| Automated test | Manual cases covered |
| --- | --- |
| AUT-01 | TC_E2E_001, TC_E2E_003, TC_PRC_006, TC_PRC_010, TC_REG_016, TC_PAY_001, TC_PAY_002, TC_PAY_005 |
| AUT-02 | TC_REG_002 to TC_REG_007, TC_VAL_006 to TC_VAL_019 (email), TC_VAL_020 to TC_VAL_027 (phone) |
| AUT-03 | TC_TKT_003 to TC_TKT_012, TC_TKT_014, TC_PRC_001, TC_PRC_002, TC_PRC_005 |

## How AI was used

The framework was set up with `npm init playwright@latest` and `npx playwright init-agents --loop=vscode`. The Playwright AI agents (**planner**, **generator** and **healer**) run in Visual Studio Code: the planner explored the live page and wrote a Markdown plan, the generator turned the plan into tests, and the healer repaired failing tests. Claude (Anthropic) was used to select and write the scenarios from the manual test results. All code was reviewed and run by the author.

The healer's changes after an earlier unstable run were: updated ticket-picker locators, handling of non-breaking spaces in the checkout summary, synchronised cart and payment assertions, invalid-email checks that tolerate persistent warning toasts, longer timeouts for the longer scenarios, and a fixed single worker.

## Known limitations

- The live event inventory is shared and cart state persists between visits, so tests must run with one worker and a fresh browser context. Running several workers caused timeouts in an earlier run.
- The suite stops at the payment page. Payment completion, the confirmation page, email and inventory updates are not covered.
- Valid, expired and agent coupon codes were not available, so only the invalid-coupon error is tested.
- The tests depend on the live site's current content (ticket types, prices and limits). If the event is edited, the assertions that read values from the page adapt, but locators may need updating.
- Open point: whether the transaction fee is charged once per order or once per ticket is still to be confirmed with Orgnyse.

## Related deliverables

| # | Deliverable |
| --- | --- |
| 1 | Test Plan |
| 2 and 3 | Test Cases and Manual Execution Results (`Orgnyse_QA_Test_Cases_and_Execution_Results.xlsx`) |
| 4 | Defect Reports (`Orgnyse_QA_Defect_Reports.xlsx`) |
| 5 | Automation Test Plan and Execution Report (this suite) |
| 6 | Test Summary Report |
