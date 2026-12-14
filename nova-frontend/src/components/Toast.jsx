import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};
const COLORS = {
  success: 'var(--green)',
  error: 'var(--red)',
  warning: 'var(--amber)',
  info: 'var(--cyan)',
};

let listeners = [];
let idCounter = 0;

export function toast(type, message, duration = 3500) {
  const id = ++idCounter;
  listeners.forEach((fn) => fn({ id, type, message }));
  setTimeout(() => {
    listeners.forEach((fn) => fn({ id, remove: true }));
  }, duration);
}

export default function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const handler = (t) => {
      if (t.remove) {
        setItems((list) => list.filter((i) => i.id !== t.id));
      } else {
        setItems((list) => [...list, t]);
      }
    };
    listeners.push(handler);
    return () => { listeners = listeners.filter((fn) => fn !== handler); };
  }, []);

  return (
    <div className="toast-container">
      {items.map((t) => {
        const Icon = ICONS[t.type] || Info;
        return (
          <div key={t.id} className={`toast ${t.type}`}>
            <Icon size={17} style={{ color: COLORS[t.type], flexShrink: 0 }} />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
