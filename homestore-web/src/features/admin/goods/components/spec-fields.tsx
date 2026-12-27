'use client';

import React from 'react';
import type { SpecSuggestion } from '../data/goods-api';
import {
  type DraftErrors,
  MAX_SPECS,
  newSpec,
  type SpecDraft,
} from '../model/goods-draft';
import { Field } from './fields';
import { focusRing, inputBox, outlineButton } from './styles';

/** Mỗi dòng một thông số. Dòng máy gợi ý theo danh mục mà để trống thì khách không thấy. */
export function SpecFields({
  specs,
  suggestions,
  errors,
  onChange,
}: {
  specs: SpecDraft[];
  suggestions: SpecSuggestion[];
  errors: DraftErrors;
  onChange: (specs: SpecDraft[]) => void;
}) {
  const change = (key: string, part: Partial<SpecDraft>) =>
    onChange(
      specs.map((spec) => (spec.key === key ? { ...spec, ...part } : spec))
    );

  return (
    <fieldset className="grid gap-4">
      <legend className="font-bold">Thông số</legend>
      <p className="text-[15px] text-[var(--color-muted)]">
        Biết gì ghi nấy. Sáu dòng đầu hiện thành ô lớn trên trang món.
      </p>
      {specs.map((spec, index) => {
        const id = `thong-so-${index}`;
        const known =
          suggestions.find(({ name }) => name === spec.name)?.values ?? [];
        const valueBox = (
          <>
            <input
              id={id}
              type="text"
              maxLength={120}
              autoComplete="off"
              list={known.length > 0 ? `${id}-da-ghi` : undefined}
              aria-label={spec.isOwn ? 'Nội dung thông số' : undefined}
              placeholder={known[0] ? `Ví dụ: ${known[0]}` : undefined}
              value={spec.value}
              onChange={(event) =>
                change(spec.key, { value: event.target.value })
              }
              className={inputBox}
            />
            {known.length > 0 && (
              <datalist id={`${id}-da-ghi`}>
                {known.map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            )}
          </>
        );

        if (!spec.isOwn)
          return (
            <Field key={spec.key} id={id} label={spec.name}>
              {valueBox}
            </Field>
          );
        const nameId = `${id}-ten`;
        return (
          <div key={spec.key} className="grid gap-2">
            <Field id={nameId} label="Tên thông số" error={errors[nameId]}>
              <input
                id={nameId}
                type="text"
                maxLength={60}
                autoComplete="off"
                placeholder="Màu, dung tích…"
                value={spec.name}
                aria-invalid={Boolean(errors[nameId]) || undefined}
                aria-describedby={`${nameId}-ghi-chu`}
                onChange={(event) =>
                  change(spec.key, { name: event.target.value })
                }
                className={inputBox}
              />
            </Field>
            {valueBox}
            <button
              type="button"
              onClick={() =>
                onChange(specs.filter(({ key }) => key !== spec.key))
              }
              className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
            >
              Bỏ thông số này
            </button>
          </div>
        );
      })}
      {specs.length < MAX_SPECS && (
        <button
          type="button"
          onClick={() => onChange([...specs, newSpec('', '', true)])}
          className={outlineButton}
        >
          Thêm thông số khác
        </button>
      )}
    </fieldset>
  );
}
