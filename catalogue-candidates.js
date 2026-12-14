// Real CJ catalogue product candidates researched for PLAYFORM's pre-launch catalogue.
// These are research references only: do not expose supplier prices or enable cart/checkout.
// A parent/owner must approve exact variants, certifications, Canadian delivery and retail pricing.
export const CANDIDATE_PRODUCTS = [
  {
    id: "cj-1739209765584121856",
    name: "Foldable 3-in-1 Wireless Charger",
    category: "wireless-charging",
    department: "mobile",
    image_url: "https://oss-cf.cjdropshipping.com/product/2024/03/04/05/e56db74e-e289-4604-a992-815283800025.jpg",
    description: "Foldable multi-device charging accessory candidate. Device compatibility, power output and electrical compliance are still under review."
  },
  {
    id: "cj-7BE889B5-A49D-40E1-9492-C811628BE18E",
    name: "Magnetic Car Phone Holder",
    category: "car-phone-mounts",
    department: "mobile",
    image_url: "https://cf.cjdropshipping.com/2044/1772744599268.jpg",
    description: "Magnetic air-vent phone mount candidate. Fit, magnet strength and vehicle compatibility need testing."
  },
  {
    id: "cj-1709516292513861632",
    name: "Magnetic Wireless Charging Stand",
    category: "wireless-charging",
    department: "mobile",
    image_url: "https://oss-cf.cjdropshipping.com/product/2023/10/04/10/0aed3637-a0a6-438e-b871-27b6e93e8f8c.jpg",
    description: "Foldable phone-holder and wireless-charging concept. Supported devices and charging specifications are not confirmed."
  },
  {
    id: "cj-2501040339171613200",
    name: "Digital Display USB-C Cable",
    category: "phone-cables",
    department: "mobile",
    image_url: "https://oss-cf.cjdropshipping.com/product/2025/01/04/03/bb451890-7dfa-4232-be2d-e4dc387f09a4_trans.jpeg",
    description: "USB-C cable candidate with a digital display. Charging standards, device compatibility and durability require review."
  },
  {
    id: "cj-1384428337052651520",
    name: "Rotating Magnetic Charging Cable",
    category: "phone-cables",
    department: "mobile",
    image_url: "https://cf.cjdropshipping.com/102b8c56-db9d-44e5-95b9-047f7761629.jpg",
    description: "Rotating magnetic cable candidate. Connector options and safe performance have not been validated."
  },
  {
    id: "cj-1922968184442175489",
    name: "Tempered Glass Screen Protector",
    category: "screen-protection",
    department: "mobile",
    image_url: "https://cf.cjdropshipping.com/f15f2c6b-4058-4f02-be02-589033542f9c.jpg",
    description: "Tempered-glass screen-protector candidate. Exact phone models, fit and included accessories need confirmation."
  },
  {
    id: "cj-1699631651921334272",
    name: "Wireless Ear-Clip Headset",
    category: "wireless-earbuds",
    department: "audio-video",
    image_url: "https://cf.cjdropshipping.com/0497762e-6c2b-4eea-b8cb-cf78de2b8819_trans.jpeg",
    description: "Open-ear style wireless headset candidate. Fit, connection stability, battery performance and audio quality require testing."
  },
  {
    id: "cj-1630518745091289088",
    name: "Compact Wireless Bluetooth Earphones",
    category: "wireless-earbuds",
    department: "audio-video",
    image_url: "https://cf.cjdropshipping.com/726d82d1-8fab-4cb2-b0d3-91a2e09ac8ee.jpg",
    description: "Compact wireless earphone candidate. Comfort, controls, battery performance and sound quality are still being assessed."
  },
  {
    id: "cj-1740912078044540928",
    name: "Rotatable Bluetooth Headset",
    category: "wireless-earbuds",
    department: "audio-video",
    image_url: "https://cf.cjdropshipping.com/quick/product/6ce8f819-e0a4-4d66-8743-ae1cb4aebef7.jpg",
    description: "Bluetooth headset candidate. Fit, build quality, connection and supported features have not been approved."
  },
  {
    id: "cj-1452182126903562240",
    name: "HD Tempered Glass Screen Protector",
    category: "screen-protection",
    department: "mobile",
    image_url: "https://cf.cjdropshipping.com/5e95afb8-4890-453a-909e-084b33ccdc18.jpg",
    description: "Screen-protector candidate. Exact phone model compatibility, dimensions and installation contents need confirmation."
  }
];

export function candidateMatches(product, query = "") {
  const q = String(query).trim().toLowerCase();
  return !q || [product.name, product.description, product.category, product.department].join(" ").toLowerCase().includes(q);
}
