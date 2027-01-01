import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { label, error, helperText, className = '', id, required = false, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink mb-1.5"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand disabled:bg-slate-50 disabled:text-slate-500 ${
          error ? 'border-red-400 focus:ring-red-200 focus:border-red-500' : 'border-line'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {!error && helperText && <p className="mt-1 text-xs text-ink-secondary">{helperText}</p>}
    </div>
  );
});

export default Input;
