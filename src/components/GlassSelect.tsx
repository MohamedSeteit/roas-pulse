import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface GlassSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface GlassSelectProps {
  value: string;
  options: GlassSelectOption[];
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export const GlassSelect: React.FC<GlassSelectProps> = ({
  value,
  options,
  onChange,
  placeholder = 'اختر...',
  className = '',
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel || placeholder}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="h-10 w-full flex items-center justify-between gap-2 px-3.5 rounded-xl border border-[#D1D5DB]/90 dark:border-white/15 bg-white/80 dark:bg-[#111827]/80 backdrop-blur-md text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] shadow-xs hover:bg-white/95 dark:hover:bg-[#1F2937]/90 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedOption?.icon && <span className="shrink-0">{selectedOption.icon}</span>}
          <span className="truncate">{selectedOption?.label || placeholder}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-[190px] rounded-2xl border border-[#E5E7EB]/90 dark:border-white/15 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl shadow-xl py-1.5 max-h-64 overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-start flex items-center justify-between gap-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#111827]/95 text-[#F9FAFB] dark:bg-[#F9FAFB]/95 dark:text-[#111827] font-black'
                    : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6]/80 dark:hover:bg-[#1F2937]/80 font-semibold'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
