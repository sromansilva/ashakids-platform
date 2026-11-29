import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export interface TabItem {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: number;
  countLabel?: string;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: "underline" | "segmented";
  ariaLabel: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  orientation?: "horizontal" | "vertical";
  className?: string;
  children?: ReactNode;
}

export interface TabPanelProps {
  value: string;
  className?: string;
  children?: ReactNode;
}

interface TabsContextValue {
  selectedValue: string;
  orientation: "horizontal" | "vertical";
  getTabId: (value: string) => string;
  getPanelId: (value: string) => string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

export function useTabsContext(): TabsContextValue | null {
  return useContext(TabsContext);
}

export function TabPanel({ value, className = "", children }: TabPanelProps) {
  const context = useContext(TabsContext);
  const isSelected = context ? context.selectedValue === value : true;
  const panelId = context ? context.getPanelId(value) : undefined;
  const tabId = context ? context.getTabId(value) : undefined;

  return (
    <div
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      tabIndex={isSelected ? 0 : -1}
      hidden={!isSelected}
      className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ak-focus)] focus-visible:ring-offset-2 ${className}`}
    >
      {isSelected ? children : null}
    </div>
  );
}

export function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  variant = "underline",
  ariaLabel,
  size = "md",
  fullWidth = false,
  orientation = "horizontal",
  className = "",
  children,
}: TabsProps) {
  const baseId = useId();

  // Gestión de estado controlado vs no controlado
  const isControlled = value !== undefined;
  const initialValue = items.find((item) => item.value === defaultValue && !item.disabled)?.value ?? items.find((item) => !item.disabled)?.value ?? "";
  const [internalValue, setInternalValue] = useState<string>(initialValue);
  const selectedValue = isControlled ? value : internalValue;

  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const getTabId = (val: string) => `${baseId}-tab-${encodeURIComponent(val)}`;
  const getPanelId = (val: string) => `${baseId}-panel-${encodeURIComponent(val)}`;

  const selectTab = (val: string) => {
    if (!isControlled) {
      setInternalValue(val);
    }
    onValueChange?.(val);
  };

  const getEnabledItems = () => items.filter((item) => !item.disabled);

  const focusAndSelectByIndex = (index: number) => {
    const enabled = getEnabledItems();
    if (enabled.length === 0) return;

    const clampedIndex = (index + enabled.length) % enabled.length;
    const target = enabled[clampedIndex];
    if (!target) return;

    selectTab(target.value);
    const btn = tabRefs.current.get(target.value);
    btn?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentValue: string) => {
    const enabled = getEnabledItems();
    if (enabled.length === 0) return;

    const currentIndex = enabled.findIndex((i) => i.value === currentValue);
    const isHorizontal = orientation === "horizontal";

    switch (e.key) {
      case "ArrowRight": {
        if (isHorizontal) {
          e.preventDefault();
          focusAndSelectByIndex(currentIndex + 1);
        }
        break;
      }
      case "ArrowLeft": {
        if (isHorizontal) {
          e.preventDefault();
          focusAndSelectByIndex(currentIndex - 1);
        }
        break;
      }
      case "ArrowDown": {
        if (!isHorizontal) {
          e.preventDefault();
          focusAndSelectByIndex(currentIndex + 1);
        }
        break;
      }
      case "ArrowUp": {
        if (!isHorizontal) {
          e.preventDefault();
          focusAndSelectByIndex(currentIndex - 1);
        }
        break;
      }
      case "Home": {
        e.preventDefault();
        focusAndSelectByIndex(0);
        break;
      }
      case "End": {
        e.preventDefault();
        focusAndSelectByIndex(enabled.length - 1);
        break;
      }
      case "Enter":
      case " ": {
        e.preventDefault();
        selectTab(currentValue);
        break;
      }
      default:
        break;
    }
  };

  // Clases por variante y tamaño
  const isSegmented = variant === "segmented";
  const isSm = size === "sm";

  // Dimensiones base: 40px en desktop, 44px en móvil (salvo sm que es más compacto)
  const tabHeightClass = isSm
    ? "h-11 sm:h-10 text-ak-micro px-3"
    : "h-11 sm:h-10 text-ak-small px-4";

  const listContainerClass = isSegmented
    ? `inline-flex items-center gap-1 p-1 rounded-[var(--ak-radius-control)] bg-[var(--ak-surface-sunken)] border border-[var(--ak-border-subtle)] ${
        fullWidth ? "w-full justify-between" : ""
      }`
    : `flex items-center gap-2 border-b border-[var(--ak-border-subtle)] ${
        fullWidth ? "w-full" : ""
      }`;

  const getTabClass = (isSelected: boolean, isDisabled: boolean) => {
    const base = `relative inline-flex items-center justify-center gap-2 motion-safe:transition-[color,background-color,border-color] motion-safe:duration-[var(--ak-dur)] motion-safe:ease-[var(--ak-ease)] select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ak-focus)] focus-visible:ring-offset-2 ${tabHeightClass} ${
      fullWidth ? "flex-1" : ""
    }`;

    if (isDisabled) {
      return `${base} opacity-50 cursor-not-allowed text-[var(--ak-text-disabled)] pointer-events-none`;
    }

    if (isSegmented) {
      const radius = "rounded-[calc(var(--ak-radius-control)-4px)]";
      if (isSelected) {
        return `${base} ${radius} bg-[var(--ak-surface-card)] border border-[var(--ak-border)] text-[var(--ak-accent-text)] font-bold focus-visible:ring-offset-[var(--ak-surface-sunken)]`;
      }
      return `${base} ${radius} border border-transparent text-[var(--ak-text-2)] hover:text-[var(--ak-text)] font-semibold hover:bg-ak-accent-soft focus-visible:ring-offset-[var(--ak-surface-sunken)]`;
    }

    // Variante Underline
    if (isSelected) {
      return `${base} border-b-[3px] border-[var(--ak-select-bar)] text-[var(--ak-text)] font-bold -mb-px focus-visible:ring-offset-[var(--ak-surface-page)]`;
    }
    return `${base} border-b-[3px] border-transparent text-[var(--ak-text-2)] hover:text-[var(--ak-text)] font-semibold focus-visible:ring-offset-[var(--ak-surface-page)]`;
  };

  // Determinar qué pestaña lleva tabindex 0 para el roving tabindex
  const hasSelectedEnabled = items.some((i) => i.value === selectedValue && !i.disabled);
  const firstEnabledValue = items.find((i) => !i.disabled)?.value;

  return (
    <TabsContext.Provider
      value={{
        selectedValue,
        orientation,
        getTabId,
        getPanelId,
      }}
    >
      <div
        className={`w-full ${
          orientation === "vertical" ? "flex flex-row gap-4" : "flex flex-col gap-3"
        } ${className}`}
      >
        <div className={orientation === "vertical" ? "min-w-0 shrink-0 max-w-full overflow-x-auto p-1" : "min-w-0 w-full max-w-full overflow-x-auto p-1"}>
          <div
            role="tablist"
            aria-label={ariaLabel}
            aria-orientation={orientation}
            className={`${listContainerClass} min-w-max ${orientation === "vertical" ? "flex-col items-stretch" : ""}`}
          >
            {items.map((item) => {
              const isSelected = item.value === selectedValue;
              const isDisabled = Boolean(item.disabled);

              // Roving tabindex: solo la seleccionada tiene 0; si la seleccionada está deshabilitada,
              // la primera habilitada tiene 0.
              let tabIndex = -1;
              if (isSelected && !isDisabled) {
                tabIndex = 0;
              } else if (!hasSelectedEnabled && item.value === firstEnabledValue) {
                tabIndex = 0;
              }

              return (
                <button
                  key={item.value}
                  ref={(el) => {
                    if (el) {
                      tabRefs.current.set(item.value, el);
                    } else {
                      tabRefs.current.delete(item.value);
                    }
                  }}
                  role="tab"
                  id={getTabId(item.value)}
                  aria-controls={getPanelId(item.value)}
                  aria-selected={isSelected}
                  aria-disabled={isDisabled ? true : undefined}
                  tabIndex={tabIndex}
                  disabled={isDisabled}
                  type="button"
                  className={getTabClass(isSelected, isDisabled)}
                  onClick={() => {
                    if (!isDisabled) {
                      selectTab(item.value);
                    }
                  }}
                  onKeyDown={(e) => handleKeyDown(e, item.value)}
                >
                  {item.icon && (
                    <span className="inline-flex items-center shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <>
                      <span
                        className="inline-flex items-center justify-center min-w-[20px] px-1.5 py-0.5 text-ak-micro font-bold tabular-nums rounded-[var(--ak-radius-pill)] bg-[var(--ak-neutral-bg)] text-[var(--ak-neutral-fg)] border border-[var(--ak-neutral-border)] ml-1"
                        aria-hidden="true"
                      >
                        {item.count}
                      </span>
                      <span className="sr-only">
                        {" "}
                        ({item.countLabel ?? `${item.count} ${item.count === 1 ? "pendiente" : "pendientes"}`})
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {children}
      </div>
    </TabsContext.Provider>
  );
}
