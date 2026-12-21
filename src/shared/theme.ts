import { Platform } from 'react-native'

// Look and feel from the "World Peas" grocery design in Figma.
export const colors = {
  green: '#426b1f',
  greenDark: '#355619',
  greenTint: '#edf3e7',
  greenTintBorder: '#d7e3ce',
  greenPressed: '#dfead7',
  navActiveBg: '#e8f0e1',
  navBorder: '#dce5d5',
  appBg: '#f5f8f2',
  border: '#e1e1e1',
  divider: '#e5e5e5',
  muted: '#757575',
  text700: '#404040',
  text600: '#525252',
}

// The design uses Newsreader; these are the closest built-in serifs.
export const serif = Platform.select({ ios: 'Georgia', default: 'serif' })

export const cardShadow = { boxShadow: '0px 0px 20px 0px rgba(0,0,0,0.1)' } as const
