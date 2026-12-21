# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

See also [AGENTS.md](AGENTS.md) for Expo-wide rules (check versioned docs before touching Expo APIs, use `npx expo install` for dependencies, never hand-edit `ios/`/`android/`).

## What this is

A small learning starter: an Expo (SDK 58, React Native 0.88, React 19, TypeScript strict) shop app with hardcoded fake products. The README gives the learner three exercises, marked `TODO 1`–`TODO 3` in the code:

1. `src/mobile/ProductListScreen.tsx`: category filter buttons (All / Drinks / Snacks / Gear) using `useState`.
2. `src/screens/CartScreen.tsx`: compute `totalInPence` with `reduce`.
3. `src/shared/CartContext.tsx`: implement `removeFromCart` (decrement, then drop lines at 0).

These are the user's exercises. Don't fill them in unless asked; when helping, prefer hints or explanations that match the hints in the code comments. README "stretch" ideas: search box, persisting the cart with AsyncStorage, real images, replacing the screen switch with React Navigation or Expo Router.

## Commands

The project uses npm (`package-lock.json`).

```bash
npm install
npx expo start          # then press w for web, or scan the QR code with Expo Go
npx tsc --noEmit        # typecheck
npx expo lint           # lint (no ESLint config yet; the first run sets one up)
```

There is no test setup.

## Architecture

- Entry: `index.ts` → `registerRootComponent(App)`. `App.tsx` wraps everything in `CartProvider` and renders `Shop`.
- **Folders:** `src/shared` (data, cart/products/session state, Supabase client, theme, alert/payments with `.web.ts` versions), `src/screens` (cart, account, admin, sign-in: used by both layouts), `src/mobile` (phone layout, `MobileShop.tsx`), `src/web` (desktop browser layout in `WebShop.web.tsx`; `WebShop.tsx` is an empty phone stub so the native bundle doesn't include it). `App.tsx` sets up the providers and picks the layout with `useIsWide()`.
- **Navigation is not Expo Router yet.** `src/mobile/MobileShop.tsx` holds a `Screen` discriminated union (`list` | `detail` with `productId` | `cart`) in `useState` and conditionally renders one screen. Screens get callbacks/ids as props (e.g. `onSelect`). AGENTS.md says to use Expo Router with routes in `src/app/`, but that directory doesn't exist. Migrating to it is one of the stretch tasks, so don't assume routes exist.
- **Cart state:** `src/shared/CartContext.tsx` stores `lines: { productId, quantity }[]` (product ids, not product objects) and exposes it through `useCart()`, which throws outside the provider. `itemCount` is derived. State updates must be immutable (new arrays/objects via `map`/`filter`/spread), as the code comments point out.
- **Data:** `src/shared/data.ts` is the only data source: the `products` array, the `Category` type, and `formatPrice`. Prices are integer pence (`priceInPence`); display them with `formatPrice` (GBP). Screens look products up by id with `products.find`.
- Styling uses `StyleSheet.create` per file, with no shared theme. Product images are emoji.
