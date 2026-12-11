# PLAYFORM — Parent review

## Project summary

PLAYFORM is a pre-launch Canadian ecommerce project. The current code branch contains a storefront refresh and research catalogue with 24 possible supplier products across Gaming, Phone & Tech, Room, Kitchen, Car, and Outdoor & Travel.

The main GitHub Pages website has not been changed. The work is on a separate GitHub branch called playform-prelaunch-build and a separate Vercel review project.

No samples or inventory have been purchased. The website does not accept orders or payments.

## What supplier research found

- 24 product variants researched with CJ supplier costs, weights, variant IDs and sample shipping estimates to Canada.
- 18 products are on hold for further quality, stock, compliance, shipping or competitor checks.
- 6 are rejected because of low-value shipping economics, weak reviews, unclear variant data or poor price competitiveness.
- 0 products are approved for sale.

The research report is docs/PRODUCT_RESEARCH.md. The step-by-step state is docs/PROJECT_STATUS.md. Six new candidates were added: thumbstick caps, rabbit touch light, 3-piece utensil rest, faucet-mounted sink rack, 2-piece seat-gap filler and magnetic windshield cover. All six remain on hold.

## Intended automation

1. Customer pays through a hosted payment provider.
2. PLAYFORM verifies the payment provider's signed webhook and stores the event once.
3. Server recalculates freight for the exact CJ variant and destination postal code.
4. Server creates and confirms a normal CJ dropshipping order.
5. Server pays the CJ order using the CJ wallet balance, once only.
6. CJ status/tracking updates are stored and sent to the customer.

The API foundation exists in code, but no payment provider or database is connected, no API key is configured, and no real supplier order has been placed.

## Costs and cash-flow risk

The catalogue's contribution figures are planning estimates, not net profit. Taxes, customs/duties, refunds, returns, replacements, advertising, chargebacks and customer support are not included.

The CJ wallet needs sufficient balance for supplier cost and shipping. Customer card payments may not become withdrawable before CJ requires the supplier payment. The project therefore still needs a realistic cash-flow plan before accepting orders.

## When parent involvement is needed

Parent/guardian involvement is reserved for the final financial setup:
- the legally eligible adult must own/administer payment accounts where the provider requires an adult;
- review the store's tax, refund, privacy and consumer obligations;
- approve the CJ wallet funding and the amount of working balance at risk;
- approve activation of real payments and live supplier ordering after sandbox tests pass.

No parent payment-account setup is needed to review the research catalogue. Keep checkout disabled until all pre-payment work is complete.
