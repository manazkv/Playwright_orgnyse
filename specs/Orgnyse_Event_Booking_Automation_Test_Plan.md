# Orgnyse QA Summit Event Booking Test Plan

## Application Overview

Plan exactly the three AUT-01–AUT-03 scenarios from the source plan for https://app.orgnyse.au/1614/qa-summit-event. Each test must create and close its own fresh browser context, begin with an empty cart, use the test event and fictional data only, and never enter card data or submit payment. Live exploration confirmed that the ticket selector starts at $0.00; it displays General Admission at $51.25 (including a $1.25 ticket fee) and Student Pass at $25.63 (including a $0.63 ticket fee). An additional $0.50 transaction fee is added to the displayed ticket totals. Buyer details and cart controls appear on the first Checkout stage; discount and agent coupon fields appear on the later payment stage. The invalid discount message observed was “No coupon found or coupon does not exist”; the agent-coupon request returned “Request failed with status code 503” during exploration, so capture the exact user-visible message on the test run and assert a warning and unchanged total rather than treating a transient 503 as a stable business response.

## Test Scenarios

### 1. Orgnyse QA Summit Event Booking

**Seed:** `tests/seed.spec.ts`

#### 1.1. AUT-01 End-to-end journey to the payment page

**File:** `tests/aut/01-end-to-end-journey-to-payment.spec.ts`

**Steps:**
  1. In a fresh browser context with an empty cart, navigate to https://app.orgnyse.au/1614/qa-summit-event and click “Book Your Seat”.
    - expect: The ticket-selection modal opens for QA Summit Event.
  2. Read the displayed name and unit price of General Admission and Student Pass. Buy one of each ticket type and use the quantity controls to set General Admission to 3 and Student Pass to 2. Read the resulting subtotal and store it as integer cents; calculate the expected subtotal from the displayed ticket prices (which include their ticket fees) times quantities, plus the single additional $0.50 transaction fee.
    - expect: Both ticket types and the requested quantities are shown.
    - expect: The subtotal equals the dynamically calculated expected amount; the $0.50 additional transaction fee is counted once.
  3. Click “Proceed to Cart”. On the Buyer/first Checkout stage, enter first name Alex, last name Tester, email alex.testerqa01@yopmail.com, and phone 0412 345 678. If an email-suggestion dialog appears, choose “No, use original”.
    - expect: The checkout cart shows General Admission ×3 and Student Pass ×2.
    - expect: The buyer fields contain the specified values and “Next” is enabled.
  4. Compare the displayed order subtotal/total with the amount captured in the ticket selector, using cents. Verify both line-item names and quantities.
    - expect: The amount matches the captured ticket-selection subtotal; cart line items and quantities match the selection.
  5. Click “Next” to reach the later Checkout/payment stage. Verify the buyer details and ticket quantities and capture the displayed total before coupon attempts.
    - expect: The later Checkout stage shows Alex Tester, alex.testerqa01@yopmail.com, 0412 345 678, and the same ticket quantities and total.
    - expect: Coupon fields are available on this stage.
  6. Enter INVALID123 in “Enter discount coupon” and click its “Apply” button.
    - expect: A warning is shown; the observed message is “No coupon found or coupon does not exist”.
    - expect: The displayed total remains unchanged.
  7. Enter INVALID123 in “Enter agent coupon” and click its “Apply” button. Capture the exact user-visible warning text during the run.
    - expect: A warning is shown and its exact text is recorded. During exploration the endpoint returned “Request failed with status code 503”; treat that as observed service behavior, not a required stable message.
    - expect: The displayed total remains unchanged.
  8. Stop at the Checkout/payment stage, close this test’s browser context, and do not enter card details or click “Pay”.
    - expect: No payment is submitted and no payment data is entered.

#### 1.2. AUT-02 Checkout form page functionality (data-driven)

**File:** `tests/aut/02-checkout-form-functionality.spec.ts`

**Steps:**
  1. In a fresh browser context with an empty cart, open the event page, click “Book Your Seat”, buy one Student Pass, and click “Proceed to Cart”.
    - expect: The first Checkout stage shows one Student Pass, the Buyer form, and the cart controls.
  2. Enter first name Alex, last name Tester, and a valid baseline email alex.testerqa01@yopmail.com. If the email suggestion appears, retain the original address.
    - expect: The values remain in their corresponding fields.
  3. For each invalid phone, fill the Phone Number field, trigger its normal validation (and attempt “Next” if required), and record the result: 0412 345; 0412 345 678 9012; abcd efgh ij; 0412!345@678. Clear the field between values.
    - expect: For every invalid phone, a warning is visible or “Next” is disabled; the form does not advance.
  4. For each valid phone, enter and validate the value: 0412 345 678; 0412345678; +61 412 345 678; (02) 9999 9999. Finish with 0412 345 678.
    - expect: No phone warning is shown for each valid value; the final phone value is 0412 345 678.
  5. With the valid phone in place, enter each invalid email and attempt “Next”: alex.example.com; alex@; @example.com; alex@example; alex@@example.com; alex..tester@example.com; <script>@example.com. Clear the email field between values.
    - expect: For each invalid email, the email warning (observed wording: “please check the email”) is visible or “Next” is disabled, and the form stays on the Buyer stage.
  6. Enter each valid email and verify no email warning: alex.tester@example.com; alex.tester+qa01@example.com; alex@mail.sub.example.com.au; ALEX.TESTER@EXAMPLE.COM. Finish with alex.testerqa01@yopmail.com, retaining the original if a suggestion dialog appears.
    - expect: No email warning is shown for each valid address; the final email field contains alex.testerqa01@yopmail.com.
  7. With all four fields valid, click “Next” and confirm progression. Do not interact with payment inputs or submit payment.
    - expect: Checkout advances beyond the Buyer stage.
  8. Return to/inspect the cart controls on the first Checkout stage. Click “ADD NEW”, select a ticket in the ticket-selection interface, set its quantity to 1, and confirm the add action.
    - expect: The add-ticket control is located on the first Checkout/cart stage, before the Buyer form is advanced; the newly chosen ticket appears in the cart with quantity 1.
  9. For the added ticket, click “+” once and then “−” once, checking the quantity and displayed line amount after each action. Then click “Delete”.
    - expect: “+” increases quantity by one and updates the amount; “−” returns quantity and amount to the prior values; “Delete” removes the ticket and updates the cart total.
  10. Close this test’s browser context without making a payment.
    - expect: No payment is submitted and the test leaves no cart state for another test.

#### 1.3. AUT-03 Ticket selection page validation

**File:** `tests/aut/03-ticket-selection-validation.spec.ts`

**Steps:**
  1. In a fresh browser context with an empty cart, navigate to the event page and click “Book Your Seat”.
    - expect: The ticket-selection modal shows a $0.00 subtotal and no tickets selected.
  2. Read the displayed names and unit prices for General Admission and Student Pass; use integer cents for all calculations. Treat each displayed unit price (which includes its ticket fee) as the per-ticket amount and add the page’s additional $0.50 transaction fee once when at least one ticket is selected.
    - expect: Both ticket names and their current displayed prices are captured dynamically; no price or quantity cap is hard-coded.
  3. Buy one General Admission ticket, then increase its quantity one click at a time until 3. After each selection/increment, wait for the displayed subtotal to update and assert it equals the displayed General Admission unit price times its quantity plus $0.50.
    - expect: After each click, the count is correct and the subtotal matches the calculated cents exactly.
  4. Add Student Pass and increase its quantity one click at a time until 2. After each click, wait for the subtotal to update and assert it equals both displayed ticket prices multiplied by their respective quantities, plus one $0.50 transaction fee.
    - expect: After each click, both counts are correct and the subtotal is exact; the additional $0.50 fee is not double-counted.
  5. For General Admission, repeatedly click “+” until the control is disabled or a limit message appears, with no more than 20 increment attempts. Record the observed maximum. Assert the displayed count and subtotal at the maximum; attempt one further increment only if the control still allows it, and verify the count and subtotal do not increase.
    - expect: A maximum quantity boundary is observed within the 20-attempt cap and an extra increment cannot exceed it.
    - expect: The subtotal at the limit matches both ticket lines at their current quantities plus one $0.50 fee.
  6. Keep General Admission at its maximum. Repeat the same capped increment process for Student Pass, record its maximum, and verify both counts and the combined subtotal. Attempt one further increment only if allowed by the control.
    - expect: Student Pass maximum is observed within the 20-attempt cap; neither ticket exceeds its maximum.
    - expect: The combined subtotal equals the two displayed unit prices multiplied by their quantities, plus one $0.50 fee.
  7. Click “−” for both ticket types until each quantity is zero, waiting for and checking the subtotal after updates. Attempt one more decrement at zero.
    - expect: Both quantities reach zero and subtotal returns to $0.00.
    - expect: An additional decrement leaves each quantity at zero and the subtotal unchanged.
  8. Close the modal and this test’s browser context.
    - expect: The test does not leave the modal or cart state open for another test.
