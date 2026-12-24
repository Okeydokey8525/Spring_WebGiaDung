'use client';

import React, { useState } from 'react';
import {
  choiceChip,
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';

const MAX_TAGS = 10;

/** Hashtag máy gợi ý và hashtag tự thêm nằm chung một hàng, bấm để bật hoặc tắt. */
export function TagPicker({
  found,
  chosen,
  onChange,
}: {
  found: string[];
  chosen: string[];
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState('');
  const all = [...new Set([...chosen, ...found])];

  const add = () => {
    const tag = text.replace(/#/g, ' ').replace(/\s+/g, ' ').trim();
    if (tag && chosen.length < MAX_TAGS)
      onChange([...new Set([...chosen, tag.toLowerCase()])]);
    setText('');
  };

  return (
    <fieldset>
      <legend className="mb-1.5 font-bold">Hashtag</legend>
      {all.length === 0 ? (
        <p>Viết vài câu có tên món, máy sẽ tự tìm hashtag.</p>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {all.map((tag) => (
            <label key={tag} className={choiceChip}>
              <input
                type="checkbox"
                className="sr-only"
                checked={chosen.includes(tag)}
                disabled={!chosen.includes(tag) && chosen.length >= MAX_TAGS}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...chosen, tag]
                      : chosen.filter((other) => other !== tag)
                  )
                }
              />
              #{tag}
            </label>
          ))}
        </div>
      )}
      <div className="mt-3 flex gap-2.5">
        <input
          type="text"
          id="bai-hashtag"
          aria-label="Thêm hashtag"
          placeholder="Thêm hashtag"
          autoComplete="off"
          maxLength={50}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            add();
          }}
          className={inputBox}
        />
        <button
          type="button"
          onClick={add}
          className={`${outlineButton} shrink-0`}
        >
          Thêm
        </button>
      </div>
    </fieldset>
  );
}
