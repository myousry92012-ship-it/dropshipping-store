# PLAYFORM — Parent review

## What has been built

PLAYFORM is a pre-launch online retail project. The existing website is being upgraded into an 18-product research catalogue across six categories:
- Gaming
- Phone & Tech
- Room
- Kitchen
- Car
- Outdoor & Travel

The project uses the existing GitHub website and free-tier tools. No inventory has been purchased, no samples have been ordered, and no customer orders or payments are being accepted.

## What the research says

Each product has a supplier variant, current CJ item price, an indicative China-to-Canada freight estimate, a proposed Canadian price and an estimated contribution after an illustrative card processing fee. The list includes items to keep, products requiring more checks, and products rejected because shipping or competition makes them unattractive.

The first promising candidates are:
- Gaming cleaning kit
- 360° metal phone stand
- Motion-sensor night lights (2-pack)
- Foldable magnetic car phone mount

They are still candidates, not final approved products. Quality, real postal-code shipping, exact stock, compliance and refund handling have to be checked before sale.

## How automatic fulfilment is intended to work

1. A customer pays through a hosted payment provider.
2. The provider sends a signed payment-confirmation event to PLAYFORM's backend.
3. The backend checks that the event is genuine and has not already been processed.
4. PLAYFORM calculates current freight for the selected variant and destination, then creates the supplier order through CJ.
5. CJ is paid from the CJ wallet; the wallet needs enough available money to cover the supplier order and shipping.
6. CJ sends status/tracking updates; PLAYFORM passes tracking to the customer.

The goal is to avoid manually copying every customer's order into CJ. The automation will not be switched on until it has passed sandbox tests.

## Parent decisions needed at the final stage

- Which adult will legally own and manage the payment-provider/business accounts.
- Which payment provider/account arrangement is appropriate.
- Who will fund and manage the CJ wallet float. Customer payments do not necessarily become withdrawable before CJ requires the supplier payment.
- Whether to proceed after reviewing costs, delivery times, taxes, returns/refunds and any account rules.

No money needs to be spent to review this research catalogue. The current site remains pre-launch and cannot accept orders.
