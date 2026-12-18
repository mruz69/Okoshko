import { useEffect } from 'react';
import WebApp from '@twa-dev/sdk';

/* Telegram's native BackButton is only used while a cabinet sub-screen is open.
   The close (X) button remains Telegram's normal Mini App control. */
export function useTelegramBackButton(visible, onBack) {
  useEffect(() => {
    const button = WebApp && WebApp.BackButton;
    if (!button) return undefined;

    if (visible) {
      button.show();
      button.onClick(onBack);
    } else {
      button.hide();
    }

    return () => {
      if (visible) {
        button.offClick(onBack);
        button.hide();
      }
    };
  }, [visible, onBack]);
}
