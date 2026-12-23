'use client';

import React from 'react';
import { inputBox } from './styles';

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="scroll-mt-28">
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {label}
      </label>
      {children}
      <div id={`${id}-ghi-chu`} className="text-[15px]">
        {error && (
          <p className="mt-1.5 font-medium text-[var(--color-price)]">
            {error}
          </p>
        )}
        {hint && <div className="mt-1.5 text-[var(--color-muted)]">{hint}</div>}
      </div>
    </div>
  );
}

const withDots = (digits: string) =>
  digits && Number(digits).toLocaleString('vi-VN');

/** Ô chỉ nhận số, tự chấm hàng nghìn khi gõ. `value` là chuỗi chữ số không có dấu chấm. */
export function NumberInput({
  id,
  value,
  unit,
  invalid,
  maxDigits = 10,
  onChange,
}: {
  id: string;
  value: string;
  unit?: string;
  invalid?: boolean;
  maxDigits?: number;
  onChange: (digits: string) => void;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={withDots(value)}
        aria-invalid={invalid || undefined}
        aria-describedby={`${id}-ghi-chu`}
        onChange={({ currentTarget: input }) => {
          const digits = input.value.replace(/\D/g, '').slice(0, maxDigits);
          const digitsAfterCaret = input.value
            .slice(input.selectionStart ?? input.value.length)
            .replace(/\D/g, '').length;
          onChange(digits && String(Number(digits)));

          // Dấu chấm thêm vào làm con trỏ nhảy về cuối; đặt lại đúng chỗ đang sửa.
          requestAnimationFrame(() => {
            let caret = input.value.length;
            for (let left = digitsAfterCaret; left > 0 && caret > 0;)
              if (/\d/.test(input.value[--caret])) left--;
            if (document.activeElement === input)
              input.setSelectionRange(caret, caret);
          });
        }}
        className={`${inputBox} ${unit ? 'pr-14' : ''} font-bold`}
      />
      {unit && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-[var(--color-muted)]"
        >
          {unit}
        </span>
      )}
    </div>
  );
}

/** Ô giá. Gõ "120" thì hỏi lại có phải 120.000 đ không, vì hay nói tắt như vậy. */
export function PriceField({
  id,
  label,
  value,
  error,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  onChange: (digits: string) => void;
}) {
  const isShort = value !== '' && Number(value) > 0 && Number(value) < 1000;

  return (
    <Field
      id={id}
      label={label}
      error={error}
      hint={
        isShort ? (
          <button
            type="button"
            onClick={() => onChange(`${value}000`)}
            className="min-h-11 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-3.5 font-bold text-[var(--color-brand)] underline"
          >
            Đổi thành {withDots(`${value}000`)} đ
          </button>
        ) : (
          hint
        )
      }
    >
      <NumberInput
        id={id}
        value={value}
        unit="đ"
        invalid={Boolean(error)}
        onChange={onChange}
      />
    </Field>
  );
}

export function Switch({
  checked,
  label,
  busy = false,
  onChange,
}: {
  checked: boolean;
  label: string;
  busy?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-disabled={busy}
      onClick={() => !busy && onChange(!checked)}
      className="group/cong-tac grid min-h-12 min-w-14 shrink-0 place-items-center rounded-[var(--radius-control)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] aria-disabled:opacity-60"
    >
      <span className="relative h-8 w-14 rounded-full bg-[var(--color-border-strong)] transition-colors group-aria-checked/cong-tac:bg-[var(--color-success)]">
        <span className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform group-aria-checked/cong-tac:translate-x-6" />
      </span>
    </button>
  );
}
