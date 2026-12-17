// Web version. On the web, React Native's Alert.alert does nothing at all, so
// this uses the browser's own pop-ups instead:
// - no buttons, or one button: window.alert (just an OK button)
// - a Cancel button plus another one: window.confirm (OK / Cancel), and
//   pressing OK runs the other button's onPress.
import type { AlertButton } from 'react-native'

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  const text = message ? `${title}\n\n${message}` : title
  const action = buttons?.find((b) => b.style !== 'cancel')
  const cancel = buttons?.find((b) => b.style === 'cancel')

  if (!cancel) {
    window.alert(text)
    action?.onPress?.()
    return
  }

  if (window.confirm(text)) {
    action?.onPress?.()
  } else {
    cancel.onPress?.()
  }
}
