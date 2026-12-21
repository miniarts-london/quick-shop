// Phone version of WebShop: nothing. The desktop layout lives in WebShop.web.tsx,
// which Metro only bundles for the web (like shared/payments.web.ts), so the
// phone app doesn't carry it. useIsWide() is always false on phones anyway.
type Props = {
  favorites: ReadonlySet<number>
  onToggleFavorite: (productId: number) => void
}

export default function WebShop(_props: Props) {
  return null
}
