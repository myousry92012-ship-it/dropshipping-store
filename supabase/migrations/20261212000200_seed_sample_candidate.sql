-- PLAYFORM first supplier candidate, saved as a DRAFT only.
-- This migration does not publish a product, enable checkout, or place a CJ order.

insert into public.products (
  slug,
  title,
  description,
  category,
  status,
  supplier,
  supplier_product_id,
  supplier_sku,
  currency,
  stock_verified,
  parent_approved_at
)
values (
  'magnetic-cable-organizer',
  'Magnetic cable organizers',
  'First sample candidate only. CJ product ID 1763402968205897728. The exact purchasable variant, sample quality, magnet/adhesive performance, current CJ-held stock, Canadian shipping cost, retail price, compliance and returns have not been verified. Do not publish until a parent/owner completes the checks.',
  'Gaming / desk',
  'draft',
  'CJdropshipping',
  '1763402968205897728',
  null,
  'CAD',
  false,
  null
)
on conflict (slug) do nothing;
