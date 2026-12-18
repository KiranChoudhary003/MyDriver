import React, { useEffect, useState } from 'react';

// Alert.alert(title, message, buttons) for the web.
// react-native-web's Alert does nothing, so this shows the same dialog the phone app shows,
// with the same buttons. <AlertHost /> (rendered once in main.jsx) draws it.
const queue = [];
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(queue[0] || null));

export const Alert = {
  alert(title, message, buttons, options) {
    queue.push({
      title: title == null ? '' : String(title),
      message: message == null ? '' : String(message),
      buttons: buttons && buttons.length ? buttons : [{ text: 'OK' }],
      cancelable: !!options?.cancelable,
      onDismiss: options?.onDismiss,
    });
    if (queue.length === 1) emit();
  },
};

const close = (alert, button) => {
  queue.shift();
  emit();
  if (button?.onPress) setTimeout(() => button.onPress(), 0);
  else if (!button && alert.onDismiss) alert.onDismiss();
};

export function AlertHost() {
  const [alert, setAlert] = useState(queue[0] || null);

  useEffect(() => {
    listeners.add(setAlert);
    return () => listeners.delete(setAlert);
  }, []);

  useEffect(() => {
    if (!alert) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const cancel = alert.buttons.find((b) => b.style === 'cancel');
      if (cancel || alert.cancelable) close(alert, cancel);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [alert]);

  if (!alert) return null;
  // Like Android: three or more buttons are stacked, otherwise they sit in one row.
  const stacked = alert.buttons.length > 2;

  return (
    <div className="rn-alert-backdrop" onClick={() => alert.cancelable && close(alert)}>
      <div className="rn-alert" role="alertdialog" aria-modal="true" aria-label={alert.title} onClick={(e) => e.stopPropagation()}>
        {alert.title ? <h2>{alert.title}</h2> : null}
        {alert.message ? <p>{alert.message}</p> : null}
        <div className={stacked ? 'rn-alert-buttons stacked' : 'rn-alert-buttons'}>
          {alert.buttons.map((b, i) => (
            <button key={i} type="button" className={b.style || 'default'} onClick={() => close(alert, b)}>
              {b.text || 'OK'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
