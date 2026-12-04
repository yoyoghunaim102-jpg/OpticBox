import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface GlassSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  searchText?: string;
}

interface GlassSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  options: GlassSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  size?: 'sm' | 'md';
  className?: string;
  menuMinWidth?: number;
}

interface MenuPosition {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export function GlassSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = 'Select...',
  searchable,
  searchPlaceholder = 'Filter options...',
  size = 'md',
  className = '',
  menuMinWidth = 220,
}: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [pos, setPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const triggerRafRef = useRef<number | null>(null);
  const menuRafRef = useRef<number | null>(null);

  const listboxId = useId();
  const showSearch = searchable ?? options.length > 10;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.sublabel ?? ''} ${opt.searchText ?? ''} ${opt.value}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 8;
    const desiredWidth = Math.min(vw - 24, Math.max(rect.width, menuMinWidth));

    const spaceBelow = vh - rect.bottom - gap - 14;
    const spaceAbove = rect.top - gap - 14;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(150, Math.min(300, openUpward ? spaceAbove : spaceBelow));

    let left = rect.left;
    if (left + desiredWidth > vw - 12) {
      left = Math.max(12, rect.right - desiredWidth);
    }

    const top = openUpward ? rect.top - gap : rect.bottom + gap;

    setPos({
      left,
      top,
      width: desiredWidth,
      maxHeight,
      openUpward,
    });
  }, [menuMinWidth]);

  const openMenu = useCallback(() => {
    computePosition();
    setQuery('');
    const idx = Math.max(
      0,
      options.findIndex((o) => o.value === value)
    );
    setHighlightIdx(idx);
    setOpen(true);
  }, [computePosition, options, value]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);

  const selectOption = useCallback(
    (opt: GlassSelectOption) => {
      onChange(opt.value);
      closeMenu();
      triggerRef.current?.focus();
    },
    [onChange, closeMenu]
  );

  // Sync floating position on resize/scroll while open
  useEffect(() => {
    if (!open) return;
    computePosition();

    const handleReposition = () => computePosition();
    window.addEventListener('resize', handleReposition, { passive: true });
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, computePosition]);

  // Outside click & Escape handling
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      closeMenu();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeMenu]);

  // Focus search input or scroll active option into view on open
  useEffect(() => {
    if (!open) return;
    const idTimer = requestAnimationFrame(() => {
      if (showSearch) {
        searchInputRef.current?.focus();
      }
      const activeEl = listRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
      activeEl?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(idTimer);
  }, [open, showSearch]);

  // Reset highlight when filter changes
  useEffect(() => {
    setHighlightIdx(0);
  }, [query]);

  // Clean up any pending rAF on unmount
  useEffect(() => {
    return () => {
      if (triggerRafRef.current !== null) cancelAnimationFrame(triggerRafRef.current);
      if (menuRafRef.current !== null) cancelAnimationFrame(menuRafRef.current);
    };
  }, []);

  // Zero-rerender optical pointer tracking on trigger
  const handleTriggerPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (triggerRafRef.current !== null) cancelAnimationFrame(triggerRafRef.current);
    triggerRafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', `${x.toFixed(1)}px`);
      el.style.setProperty('--my', `${y.toFixed(1)}px`);
      triggerRafRef.current = null;
    });
  };

  // Zero-rerender optical refraction pointer tracking on floating menu panel
  const handleMenuPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (menuRafRef.current !== null) cancelAnimationFrame(menuRafRef.current);
    menuRafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', `${x.toFixed(1)}px`);
      el.style.setProperty('--my', `${y.toFixed(1)}px`);
      menuRafRef.current = null;
    });
  };

  const handleKeyboardNav = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((prev) => {
        const next = filteredOptions.length ? (prev + 1) % filteredOptions.length : 0;
        const el = listRef.current?.children[next] as HTMLElement | undefined;
        el?.scrollIntoView({ block: 'nearest' });
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((prev) => {
        const next = filteredOptions.length
          ? (prev - 1 + filteredOptions.length) % filteredOptions.length
          : 0;
        const el = listRef.current?.children[next] as HTMLElement | undefined;
        el?.scrollIntoView({ block: 'nearest' });
        return next;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[highlightIdx];
      if (target) selectOption(target);
    }
  };

  const heightClass = size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-3.5 text-sm';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        data-open={open ? 'true' : 'false'}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleKeyboardNav}
        onPointerMove={handleTriggerPointerMove}
        onPointerEnter={() => triggerRef.current?.style.setProperty('--hover', '1')}
        onPointerLeave={() => triggerRef.current?.style.setProperty('--hover', '0')}
        className={`optic-glass-trigger w-full min-w-0 rounded-xl text-white flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 cursor-pointer overflow-hidden ${heightClass} ${className}`}
      >
        <span className="truncate text-left font-medium text-white/92">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-white/60 transition-transform duration-200 ${
            open ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <div
                style={{
                  position: 'fixed',
                  left: pos.left,
                  top: pos.top,
                  width: pos.width,
                  transform: pos.openUpward ? 'translateY(-100%)' : undefined,
                  zIndex: 100,
                }}
              >
                <motion.div
                  ref={menuRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel}
                  initial={{ opacity: 0, y: pos.openUpward ? 6 : -6, scale: 0.97 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
                  }}
                  exit={{
                    opacity: 0,
                    y: pos.openUpward ? 4 : -4,
                    scale: 0.975,
                    transition: { duration: 0.11, ease: [0.4, 0, 1, 1] },
                  }}
                  onPointerMove={handleMenuPointerMove}
                  onPointerEnter={() => menuRef.current?.style.setProperty('--hover', '1')}
                  onPointerLeave={() => menuRef.current?.style.setProperty('--hover', '0')}
                  onKeyDown={handleKeyboardNav}
                  className="optic-glass-menu rounded-2xl overflow-hidden"
                >
                  {/* Refractive glass overlays synced to pointer */}
                  <div className="optic-glass-menu-refraction" aria-hidden="true" />
                  <div className="optic-glass-menu-caustic" aria-hidden="true" />
                  <div className="optic-glass-menu-prism" aria-hidden="true" />

                  <div className="relative z-10 flex flex-col">
                    {showSearch && (
                      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-white/10">
                        <Search className="w-3.5 h-3.5 text-white/45 shrink-0" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={searchPlaceholder}
                          className="w-full bg-transparent text-xs text-white placeholder:text-white/40 focus:outline-none"
                        />
                      </div>
                    )}

                    <div
                      ref={listRef}
                      style={{ maxHeight: pos.maxHeight }}
                      className="optic-scroll overflow-y-auto p-1.5 space-y-0.5"
                    >
                      {filteredOptions.length === 0 ? (
                        <div className="px-3 py-5 text-center text-xs text-white/45">
                          No matching options
                        </div>
                      ) : (
                        filteredOptions.map((opt, idx) => {
                          const isSelected = opt.value === value;
                          const isHighlighted = idx === highlightIdx;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              data-selected={isSelected ? 'true' : 'false'}
                              onMouseEnter={() => setHighlightIdx(idx)}
                              onClick={() => selectOption(opt)}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors duration-100 cursor-pointer ${
                                isSelected
                                  ? 'bg-white/16 text-white font-medium'
                                  : isHighlighted
                                    ? 'bg-white/10 text-white'
                                    : 'text-white/78 hover:text-white'
                              }`}
                            >
                              <span className="truncate text-[13px]">{opt.label}</span>
                              <span className="flex items-center gap-2 shrink-0">
                                {opt.sublabel && (
                                  <span className="text-[11px] text-white/45 font-mono truncate max-w-[110px]">
                                    {opt.sublabel}
                                  </span>
                                )}
                                {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
