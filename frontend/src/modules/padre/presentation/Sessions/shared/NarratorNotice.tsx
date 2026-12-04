import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import './narrator-notice.css';

export function NarratorNotice({ message }: { message: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(Boolean(message));
    if (!message) return;
    const timer = window.setTimeout(() => setVisible(false), 4000);
    return () => window.clearTimeout(timer);
  }, [message]);
  if (!message || !visible) return null;
  return <div className="asha-narrator-toast" role="status"><p>{message}</p><button type="button" aria-label="Cerrar aviso" onClick={() => setVisible(false)}><X size={18} aria-hidden="true"/></button></div>;
}
