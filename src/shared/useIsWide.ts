import { Platform, useWindowDimensions } from 'react-native'

// True in a desktop-sized browser window. Then the app shows a standard web
// shop layout (src/web/WebShop.web.tsx). Phones, and narrow browser windows, keep the
// mobile layout.
export const WIDE_BREAKPOINT = 900

export function useIsWide() {
  const { width } = useWindowDimensions()
  return Platform.OS === 'web' && width >= WIDE_BREAKPOINT
}
