# Bakery landing page (Arabic, RTL)

Arabic name: مخبز حنين

A one-page site for a bakery: products with prices, a shopping cart and a live order summary.

**Live demo:** https://hussien-bakery.surge.sh

## What it does

- Hero section with the bakery's promise and opening details.
- Product grid with prices, "featured" badges and add-to-cart buttons.
- Sticky order summary: cart items, quantities, total and a free-delivery threshold.
- Story section and product photography.
- Responsive layout, Arabic RTL, smooth-scroll navigation.

## Tech

- HTML, CSS and vanilla JavaScript.
- Product data in `js/data.js`, cart and UI logic in `js/app.js`.
- Photos in `img/`.

## Run it locally

```bash
python3 -m http.server 8000
```

## Notes

- Front-end demo: the cart lives in the page and resets on reload. There is no payment step and no backend.
- Products, prices and photos are sample content.
