// Phone version: just React Native's Alert. Metro uses alert.web.ts for the web build.
import { Alert, type AlertButton } from 'react-native'

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  Alert.alert(title, message, buttons)
}
