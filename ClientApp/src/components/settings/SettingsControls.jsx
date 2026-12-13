import React from 'react';

/**
 * Figma-matched rounded checkbox ("Check button" #374:1142)
 * 22x22px, 6px radius, #544F72 border & active fill with white check mark
 */
export function SettingsCheckbox({
  id,
  checked,
  onChange,
  label,
  disabled = false,
  onUiClick,
}) {
  function handleToggle() {
    if (disabled) return;
    onUiClick?.();
    onChange(!checked);
  }

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-3 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer group'
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={Boolean(checked)}
        disabled={disabled}
        onChange={handleToggle}
        className="sr-only peer"
      />
      <span
        aria-hidden="true"
        className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] border-[1.5px] transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[#544F72]/40 peer-focus-visible:ring-offset-1 ${
          checked
            ? 'border-[#544F72] bg-[#544F72] shadow-xs'
            : 'border-[#544F72] bg-transparent group-hover:bg-[#544F72]/10'
        }`}
      >
        {checked && (
          <svg
            viewBox="0 0 14 14"
            className="h-3.5 w-3.5 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2.5 7.3L5.6 10.4L11.5 3.6" />
          </svg>
        )}
      </span>
      {label && (
        <span className="text-[14px] leading-[21px] text-[#9C855F] group-hover:text-[#756046] transition-colors">
          {label}
        </span>
      )}
    </label>
  );
}

/**
 * Circular radio button matching Gradey's #544F72 control language
 * (Requested for Grading Scale in Academic Preferences)
 */
export function SettingsRadio({
  id,
  name,
  checked,
  onChange,
  label,
  onUiClick,
}) {
  function handleSelect() {
    onUiClick?.();
    onChange();
  }

  return (
    <label
      htmlFor={id}
      className="inline-flex items-center gap-2.5 cursor-pointer select-none group"
    >
      <input
        id={id}
        name={name}
        type="radio"
        checked={Boolean(checked)}
        onChange={handleSelect}
        className="sr-only peer"
      />
      <span
        aria-hidden="true"
        className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[#544F72]/40 peer-focus-visible:ring-offset-1 ${
          checked
            ? 'border-[#544F72] bg-white'
            : 'border-[#544F72] bg-transparent group-hover:bg-[#544F72]/10'
        }`}
      >
        <span
          className={`h-[11px] w-[11px] rounded-full bg-[#544F72] transition-transform duration-150 ${
            checked ? 'scale-100' : 'scale-0'
          }`}
        />
      </span>
      {label && (
        <span
          className={`text-[14px] leading-[21px] transition-colors ${
            checked ? 'text-[#2C293E] font-medium' : 'text-[#9C855F] group-hover:text-[#756046]'
          }`}
        >
          {label}
        </span>
      )}
    </label>
  );
}

/**
 * Figma-matched toggle switch ("Component 1" #374:1191)
 * 64x32px pill: Off = #D4BA8F track + #FFE9C0 thumb, On = #544F72 track + #2A244C thumb
 */
export function SettingsToggle({
  id,
  checked,
  onChange,
  ariaLabel,
  onUiClick,
}) {
  function handleClick() {
    onUiClick?.();
    onChange(!checked);
  }

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={ariaLabel}
      onClick={handleClick}
      className={`relative inline-flex h-[32px] w-[64px] shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#544F72]/50 focus-visible:ring-offset-2 ${
        checked ? 'bg-[#544F72]' : 'bg-[#D4BA8F]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-[24px] w-[24px] rounded-full shadow-xs transition-all duration-200 ${
          checked
            ? 'translate-x-[35px] bg-[#2A244C] ring-1 ring-[#FFE9C0]/30'
            : 'translate-x-[5px] bg-[#FFE9C0]'
        }`}
      />
    </button>
  );
}

/**
 * Figma-matched dropdown (#FDFDFD bg, 1px #756046 border, 10px radius, custom chevron)
 */
export function SettingsSelect({
  id,
  value,
  onChange,
  options = [],
  className = 'w-[247px]',
  ariaLabel,
  onUiClick,
}) {
  return (
    <div className={`relative inline-block ${className}`}>
      <select
        id={id}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => {
          onUiClick?.();
          onChange(e.target.value);
        }}
        className="h-[36px] w-full appearance-none rounded-[10px] border border-[#756046] bg-[#FDFDFD] pl-3.5 pr-9 text-[14px] font-medium text-[#2C293E] shadow-[0_1px_0_rgba(117,96,70,0.08)] transition-colors hover:border-[#544F72] focus:border-[#544F72] focus:outline-none focus:ring-2 focus:ring-[#544F72]/20 cursor-pointer"
      >
        {options.map((opt) => {
          const val = typeof opt === 'object' ? opt.value : opt;
          const lbl = typeof opt === 'object' ? opt.label : opt;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#756046]">
        <svg viewBox="0 0 18 10" className="h-[9px] w-[16px]" fill="none">
          <path
            d="M1.5 1.5L9 8.5L16.5 1.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </div>
  );
}

/**
 * Figma-matched input box (#FDFDFD bg, 1px #756046 border, 10px radius)
 */
export function SettingsInput({
  className = '',
  ...props
}) {
  return (
    <input
      {...props}
      className={`h-[36px] rounded-[10px] border border-[#756046] bg-[#FDFDFD] px-3 text-[14px] font-medium text-[#2C293E] placeholder:text-[#9C855F]/70 shadow-[0_1px_0_rgba(117,96,70,0.08)] transition-colors hover:border-[#544F72] focus:border-[#544F72] focus:outline-none focus:ring-2 focus:ring-[#544F72]/20 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    />
  );
}

/**
 * Figma-matched pill action buttons
 */
export function SettingsButton({
  variant = 'secondary',
  className = '',
  children,
  onClick,
  onUiClick,
  type = 'button',
  disabled = false,
}) {
  const styles = {
    secondary:
      'border border-[#756046] bg-[#F6EDDA] text-[#5E4D36] hover:bg-[#EFE0C2] hover:text-[#2C293E]',
    primary:
      'border border-[#2C293E] bg-[#2C293E] text-white hover:bg-[#3E3A57]',
    accent:
      'border border-[#544F72] bg-[#544F72] text-white hover:bg-[#433E5D]',
    warning:
      'border border-[#B7741D] bg-[#FFF1D2] text-[#8B520E] hover:bg-[#FFE3AE]',
    danger:
      'border border-[#B42318] bg-[#FEECEB] text-[#B42318] hover:bg-[#B42318] hover:text-white',
    dangerSolid:
      'border border-[#B42318] bg-[#B42318] text-white hover:bg-[#912018]',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        onUiClick?.();
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-1.5 text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        styles[variant] || styles.secondary
      } ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Section container matching Figma's top/bottom #CCBA9D horizontal rules around section headings
 */
export function SettingsSection({ title, first = false, children }) {
  return (
    <section className={first ? 'mt-4' : 'mt-9'}>
      <div
        className={`${
          first ? '' : 'border-t border-[#CCBA9D] pt-4'
        } border-b border-[#CCBA9D] pb-4`}
      >
        <h2 className="pl-2.5 text-[21px] sm:text-[22px] font-semibold leading-[29px] tracking-[-0.0226em] text-[#2C293E]">
          {title}
        </h2>
      </div>
      <div className="px-2.5 pt-5 space-y-6">{children}</div>
    </section>
  );
}

/**
 * Clean left-label / right-control setting row
 */
export function SettingsRow({ title, description, control, align = 'center', children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6">
      <div className={`min-w-0 flex-1 ${align === 'start' ? 'sm:self-start' : ''}`}>
        <div className="text-[16px] font-medium leading-[24px] text-[#2C293E]">
          {title}
        </div>
        {description && (
          <p className="mt-0.5 text-[14px] leading-[21px] text-[#9C855F]">
            {description}
          </p>
        )}
        {children && <div className="mt-3">{children}</div>}
      </div>
      {control && <div className="shrink-0 flex items-center">{control}</div>}
    </div>
  );
}

/**
 * Reusable Gradey confirmation / action modal
 */
export function SettingsModal({ open, title, onClose, children }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C293E]/50 px-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-[500px] rounded-[16px] border border-[#756046] bg-[#FFF9ED] p-6 shadow-[0_24px_60px_rgba(44,41,62,0.28)] animate-enter">
        <div className="flex items-start justify-between gap-4 border-b border-[#CCBA9D] pb-3.5">
          <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#2C293E]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[#756046] hover:bg-[#FFE9C0] hover:text-[#2C293E] cursor-pointer transition-colors"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
