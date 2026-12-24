'use client';

import React from 'react';
import { choiceChip } from '@/features/admin/goods/components/styles';
import {
  type ArticleTopic,
  topicList,
  TOPICS,
} from '@/features/articles/model/article';

export function TopicPicker({
  chosen,
  onChange,
}: {
  chosen: ArticleTopic | null;
  onChange: (topic: ArticleTopic) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-bold">Chuyên mục</legend>
      <div className="flex flex-wrap gap-2.5">
        {topicList.map((topic) => (
          <label key={topic} className={choiceChip}>
            <input
              type="radio"
              name="chuyen-muc"
              className="sr-only"
              checked={topic === chosen}
              onChange={() => onChange(topic)}
            />
            {TOPICS[topic]}
          </label>
        ))}
      </div>
      <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
        Máy tự xếp theo bài viết. Chưa đúng thì bấm chọn lại.
      </p>
    </fieldset>
  );
}
