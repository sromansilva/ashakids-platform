import React from 'react';
import {
  CircleCheck,
  TriangleAlert,
  CircleAlert,
  Info,
  CircleDashed,
  type LucideIcon,
} from 'lucide-react';

export type StatusBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type StatusBadgeSize = 'sm' | 'md';

export interface StatusBadgeProps {
  /** Tono semántico de la pastilla */
  tone: StatusBadgeTone;
  /** Texto visible obligatorio que describe el estado */
  children: string;
  /**
   * Icono opcional para sobrescribir el icono por defecto del tono.
   * Por defecto:
   * - success: CircleCheck
   * - warning: TriangleAlert
   * - danger: CircleAlert
   * - info: Info
   * - neutral: CircleDashed
   */
  icon?: LucideIcon | React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }> | React.ReactElement;
  /** Tamaño de la pastilla: 'md' (por defecto, 4px 12px) o 'sm' (compacto, 2px 8px) */
  size?: StatusBadgeSize;
  /** Clases adicionales */
  className?: string;
}

const DEFAULT_TONE_ICONS: Record<StatusBadgeTone, LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  info: Info,
  neutral: CircleDashed,
};

const TONE_CLASSES: Record<StatusBadgeTone, string> = {
  success: 'bg-ak-success-bg border-ak-success-border text-ak-success-fg',
  warning: 'bg-ak-warning-bg border-ak-warning-border text-ak-warning-fg',
  danger: 'bg-ak-danger-bg border-ak-danger-border text-ak-danger-fg',
  info: 'bg-ak-info-bg border-ak-info-border text-ak-info-fg',
  neutral: 'bg-ak-neutral-bg border-ak-neutral-border text-ak-neutral-fg',
};

const SIZE_CLASSES: Record<StatusBadgeSize, string> = {
  sm: 'px-2 py-0.5 gap-1',
  md: 'px-3 py-1 gap-1.5',
};

/**
 * Pastilla de estado semántica accesible con icono y texto obligatorios.
 * Cumple con WCAG AA, tipografía micro (12/16 px, peso 700) y tokens semánticos AshaKids.
 */
export function StatusBadge({
  tone,
  children,
  icon,
  size = 'md',
  className = '',
}: StatusBadgeProps) {
  const toneClass = TONE_CLASSES[tone] ?? TONE_CLASSES.neutral;
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;

  let renderedIcon: React.ReactNode = null;
  const iconSize = 14;

  if (icon) {
    if (React.isValidElement(icon)) {
      const element = icon as React.ReactElement<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
      renderedIcon = React.cloneElement(
        element,
        {
          size: iconSize,
          'aria-hidden': 'true',
          className: `shrink-0 ${element.props.className ?? ''}`.trim(),
        }
      );
    } else {
      const CustomIcon = icon as React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
      renderedIcon = <CustomIcon size={iconSize} aria-hidden="true" className="shrink-0" />;
    }
  } else {
    const DefaultIcon = DEFAULT_TONE_ICONS[tone] ?? CircleDashed;
    renderedIcon = <DefaultIcon size={iconSize} aria-hidden="true" className="shrink-0" />;
  }

  return (
    <span
      data-tone={tone}
      data-size={size}
      className={`inline-flex items-center border rounded-ak-pill text-ak-micro font-bold select-none ${toneClass} ${sizeClass} ${className}`.trim()}
    >
      {renderedIcon}
      <span>{children}</span>
    </span>
  );
}
