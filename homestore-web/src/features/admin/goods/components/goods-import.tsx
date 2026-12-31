'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createGoods, suggestCategory, uploadPhoto, type CategoryChoice } from '../data/goods-api';
import { preparePhoto } from '../data/prepare-photo';
import {
  CREATE_HEADER, IMPORT_LIMIT, normalizeCell, readCreateTable, templateHref, type ImportGroup, type ImportKind,
} from '../model/goods-import';
import { ChoicesGate } from './choices-gate';
import { StockReceiptForm } from './stock-receipt-form';
import { inputBox, mainButton, outlineButton, pageTitle } from './styles';

export function GoodsImport({ initialRestock, initialPlan }: { initialRestock: boolean; initialPlan: string }) {
  const [restock, setRestock] = useState(initialRestock);
  return (
    <>
      <h1 className={pageTitle}>Nhập hàng loạt</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={!restock} className={restock ? outlineButton : mainButton}
          onClick={() => setRestock(false)}>Tạo món mới</button>
        <button type="button" aria-pressed={restock} className={restock ? mainButton : outlineButton}
          onClick={() => setRestock(true)}>Nhập thêm theo SKU</button>
      </div>
      <div hidden={restock}>
        <ChoicesGate>{({ categories }) => <ImportForm categories={categories} />}</ChoicesGate>
      </div>
      <div hidden={!restock}>
        <StockReceiptForm initialPlan={initialPlan} />
      </div>
    </>
  );
}

function ImportForm({ categories }: { categories: CategoryChoice[] }) {
  const [source, setSource] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [groups, setGroups] = useState<ImportGroup[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const uploaded = useRef(new Map<File, string>());
  const byName = Map.groupBy(files, ({ name }) => normalizeCell(name));
  const fileIssues = (kind: ImportKind) => kind.pictures.flatMap((name) => {
    const matches = byName.get(normalizeCell(name))?.length ?? 0;
    return matches === 1 ? [] : [matches ? `Trùng tên tệp ${name}` : `Thiếu ảnh ${name}`];
  });
  const ready = groups.filter((group) => !group.id && group.categoryId && group.errors.length === 0
    && group.kinds.every((kind) => kind.errors.length === 0 && fileIssues(kind).length === 0));
  const update = (key: string, part: Partial<ImportGroup>) =>
    setGroups((existing) => existing.map((group) => group.key === key ? { ...group, ...part } : group));

  const preview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = readCreateTable(source, categories);
    setGroups(parsed.rowCount <= IMPORT_LIMIT ? parsed.groups : []);
    setMessage(parsed.rowCount > IMPORT_LIMIT ? `Chia bảng thành các lô tối đa ${IMPORT_LIMIT} dòng.`
      : parsed.rowCount ? `${parsed.groups.length} món, ${parsed.rowCount} dòng.` : 'Chưa có dòng sản phẩm.');
  };

  const suggest = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    let matched = 0;
    try {
      for (const group of groups.filter(({ categoryId, name }) => !categoryId && name)) {
        const categoryId = await suggestCategory(group.name);
        if (categoryId && categories.some(({ id }) => id === categoryId)) {
          update(group.key, { categoryId });
          matched++;
        }
      }
      setMessage(matched ? `Đã gợi ý danh mục cho ${matched} món. Kiểm tra trước khi tạo.`
        : 'Chưa có gợi ý. Chọn danh mục trong bảng.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Chưa tải được gợi ý.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const submit = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    let done = 0;
    try {
      for (const group of ready) {
        if (!group.categoryId) continue;
        try {
          const kinds = [];
          for (const kind of group.kinds) {
            const images = [];
            for (const name of kind.pictures) {
              const file = byName.get(normalizeCell(name))?.[0];
              if (!file) throw new Error(`Thiếu ảnh ${name}`);
              let url = uploaded.current.get(file);
              if (!url) {
                url = await uploadPhoto(await preparePhoto(file));
                uploaded.current.set(file, url);
              }
              images.push(url);
            }
            kinds.push({
              id: null, title: kind.title || null, sku: kind.sku || undefined, diameterCm: kind.diameterCm,
              price: kind.price, compareAtPrice: null, quantity: kind.quantity, quantitySeen: null, images,
            });
          }
          const goods = await createGoods({
            name: group.name, categoryId: group.categoryId, brandId: null,
            shortDescription: group.description || null, description: null, onSale: false,
            weightGrams: null, lengthCm: null, widthCm: null, heightCm: null,
            images: kinds.flatMap(({ images }) => images), kinds,
            specs: [
              { name: 'Chất liệu', value: group.material },
              { name: 'Dùng bếp', value: group.stovetops },
            ].filter(({ value }) => value),
          });
          update(group.key, { id: goods.id, failure: undefined });
          done++;
        } catch (error) {
          update(group.key, { failure: error instanceof Error ? error.message : 'Chưa tạo được món.' });
        }
      }
      setMessage(`Đã tạo ${done} trong ${ready.length} món ở trạng thái đang ẩn.`);
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 grid gap-5">
      <form onSubmit={preview} className="grid max-w-3xl gap-3">
        <p>Mỗi dòng là một loại, lặp lại tên món để gom các loại. Điền giá, tồn và tên tệp ảnh của từng loại. Dùng dấu | giữa các tệp hoặc dấu phẩy giữa các loại bếp.</p>
        <a href={templateHref(CREATE_HEADER)} download="mau-nhap-hang.tsv" className="w-fit font-semibold underline">
          Tải bảng mẫu cho Excel
        </a>
        <label className="grid gap-1 font-semibold">
          Bảng sản phẩm
          <textarea rows={5} disabled={busy} maxLength={90_000} value={source}
            onChange={(event) => { setSource(event.target.value); setGroups([]); }}
            placeholder={CREATE_HEADER} className={inputBox} />
        </label>
        <label className="grid gap-1 font-semibold">
          Chọn các tệp ảnh của lô
          <input type="file" multiple accept="image/*" disabled={busy}
            onChange={(event) => { uploaded.current.clear(); setFiles(Array.from(event.target.files ?? [])); }} />
        </label>
        <button className={outlineButton} disabled={busy}>Kiểm tra bảng</button>
      </form>
      {groups.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={outlineButton} disabled={busy} onClick={suggest}>Gợi ý danh mục còn thiếu</button>
          <button type="button" className={mainButton} disabled={busy || !ready.length} onClick={submit}>
            {busy ? 'Đang xử lý…' : `Tạo ${ready.length} món đang ẩn`}
          </button>
        </div>
      )}
      <p role="status" className="font-semibold">{message}</p>
      {groups.map((group) => (
        <section key={group.key} className="min-w-0 rounded-xl border border-[var(--color-border)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="break-all text-lg font-bold">{group.name || 'Chưa nhập tên món'} · {group.kinds.length} loại</h2>
            {group.id ? (
              <Link href={`/admin/products/${group.id}`} className="font-semibold underline">Mở món vừa tạo</Link>
            ) : (
              <select aria-label={`Danh mục cho ${group.name}`} value={group.categoryId ?? ''} disabled={busy}
                onChange={(event) => update(group.key, { categoryId: Number(event.target.value) || null })}
                className={`${inputBox} w-full sm:max-w-72`}>
                <option value="">{group.category || 'Chọn danh mục'}</option>
                {categories.map(({ id, name, rootId }) => (
                  <option key={id} value={id}>
                    {id !== rootId ? `${categories.find((parent) => parent.id === rootId)?.name ?? ''} / ` : ''}{name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {[...group.errors, group.failure].filter(Boolean).map((error, index) => (
            <p key={index} className="mt-1 text-[var(--color-price)]">{error}</p>
          ))}
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead><tr className="bg-[var(--color-brand-soft)]">
                {['Dòng', 'Loại hàng', 'SKU', 'Giá (đ)', 'Tồn', 'Ảnh và kiểm tra'].map((label) =>
                  <th key={label} scope="col" className="p-2">{label}</th>)}
              </tr></thead>
              <tbody>
                {group.kinds.map((kind) => (
                  <tr key={kind.number} className="border-b border-[var(--color-border)]">
                    <td className="p-2">{kind.number}</td>
                    <td className="p-2">{kind.title || 'Mặc định'}{kind.diameterCm ? ` · ${kind.diameterCm} cm` : ''}</td>
                    <td className="p-2">{kind.sku || 'Tự tạo'}</td>
                    <td className="p-2">{Number.isFinite(kind.price) ? kind.price.toLocaleString('vi-VN') : '–'}</td>
                    <td className="p-2">{Number.isFinite(kind.quantity) ? kind.quantity : '–'}</td>
                    <td className="p-2">
                      {kind.pictures.join(', ') || 'Chưa chọn ảnh'}
                      {!group.id && [...kind.errors, ...fileIssues(kind)].map((error, index) => (
                        <p key={index} className="text-[var(--color-price)]">{error}</p>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
