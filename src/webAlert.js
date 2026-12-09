import { Alert, Platform } from 'react-native';

// React Native's Alert.alert is a no-op on web; use browser dialogs instead.
if (Platform.OS === 'web') {
  Alert.alert = (title, message, buttons) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const list = Array.isArray(buttons) ? buttons : [];
    if (list.length > 1) {
      const cancel = list.find(b => b.style === 'cancel');
      const action = list.find(b => b !== cancel) || list[0];
      const run = window.confirm(text) ? action : cancel;
      run?.onPress?.();
      return;
    }
    window.alert(text);
    list[0]?.onPress?.();
  };
}
