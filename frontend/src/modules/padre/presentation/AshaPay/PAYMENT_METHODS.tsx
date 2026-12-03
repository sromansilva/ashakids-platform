import { B } from "@/shared/presentation/theme/brand/B";

// ─── ASHA Pay ──────────────────────────────────────────────────────────────────

export const PAYMENT_METHODS = [
  { id: "card",     icon: "💳", label: "Tarjeta",          sub: "Crédito o Débito",            color: "var(--color-violet-700)", bg: "var(--color-violet-50)",  border: "var(--color-violet-200)" },
  { id: "yape",     icon: "📱", label: "Yape",             sub: "Pago inmediato",               color: "var(--color-violet-600)", bg: "var(--color-violet-100)", border: "var(--color-violet-300)" },
  { id: "plin",     icon: "📲", label: "Plin",             sub: "Rápido y sin comisión",        color: "var(--color-teal-700)",   bg: "var(--color-teal-50)",    border: "var(--color-teal-200)" },
  { id: "gpay",     icon: "🟢", label: "Google Pay",       sub: "Paga con tu cuenta Google",   color: "var(--color-ok-ink)",     bg: "var(--color-ok-soft)",    border: "var(--color-ok)" },
  { id: "apple",    icon: "🍎", label: "Apple Pay",        sub: "Touch o Face ID",             color: "var(--color-ink)",        bg: "var(--color-surface-2)",  border: "var(--color-line)" },
  { id: "paypal",   icon: "🅿️", label: "PayPal",           sub: "Protección al comprador",     color: "var(--color-violet-700)", bg: "var(--color-violet-50)",  border: "var(--color-violet-200)" },
  { id: "transfer", icon: "🏦", label: "Transferencia",    sub: "Cuenta bancaria",             color: "var(--color-teal-700)",   bg: "var(--color-teal-100)",   border: "var(--color-teal-300)" },
  { id: "wallet",   icon: "💙", label: "Wallet ASHA",      sub: "S/ 120.00 disponibles",       color: B.violet,                  bg: B.violetLight,             border: "var(--color-violet-400)" },
];
