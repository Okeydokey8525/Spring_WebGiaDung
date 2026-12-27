import React from 'react';
import type { CategoryChoice } from '../data/goods-api';
import { choiceChip } from './styles';

/** Bấm nhóm lớn rồi mới hiện nhóm nhỏ bên trong, để điện thoại không phải lướt qua mấy chục nút. */
export function CategoryChips({
  categories,
  chosenId,
  onChoose,
}: {
  categories: CategoryChoice[];
  chosenId: number | null;
  onChoose: (id: number) => void;
}) {
  const root = categories.find(
    ({ id }) => id === categories.find((item) => item.id === chosenId)?.rootId
  );
  const inside = categories.filter(
    ({ id, rootId }) => root && rootId === root.id && id !== root.id
  );
  const chips = (
    choices: CategoryChoice[],
    group: string,
    checkedId?: number
  ) => (
    <div className="flex flex-wrap gap-2.5">
      {choices.map(({ id, name }) => (
        <label key={id} className={choiceChip}>
          <input
            type="radio"
            name={group}
            className="sr-only"
            checked={id === checkedId}
            onChange={() => onChoose(id)}
          />
          {name}
        </label>
      ))}
    </div>
  );

  return (
    <>
      {chips(
        categories.filter(({ id, rootId }) => id === rootId),
        'danh-muc',
        root?.id
      )}
      {root && inside.length > 0 && (
        <div
          role="group"
          aria-label={`Trong ${root.name}`}
          className="mt-3 rounded-[var(--radius-surface)] bg-[var(--color-surface-subtle)] p-3"
        >
          <p className="mb-2 font-medium">Trong {root.name}, món này là</p>
          {chips(inside, 'danh-muc-con', chosenId ?? undefined)}
        </div>
      )}
    </>
  );
}
