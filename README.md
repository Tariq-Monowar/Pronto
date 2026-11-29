# Pronto Leidschendam: demo ordering site

Next.js, Tailwind, Motion, Zustand. Customer side only.

    npm install
    cp .env.example .env.local   # fill in
    npm run dev                  # http://localhost:3400

- `src/data/menu.json`: 163 products with prices, copied from the public Sneleten page (29 Nov 2026).
- `src/data/zones.json`: 64 delivery zones from prontoleidschendam.nl.
- `src/lib/menu.ts`: choices per product, price check, delivery cost. `EXTRA_TOPPING_PRICE` is an example value.
- `src/lib/pizza.ts`: draws each pizza from its ingredients.
- `src/app/api/assistant`, `voice`: Groq order helper and speech to text.
- `src/app/api/orders`: checks every price on the server, saves to `data/orders` (on Vercel: encrypted in a private Blob store), mails the kitchen.
- `/keuken/<id>?t=...`: signed link in the kitchen mail to change the status.

Before going live: confirm menu, prices, sizes, hours and allergens with the restaurant; connect iDEAL; set `DEMO_MODE=0` and remove noindex.
