'use client';

import { Field } from '@/features/admin/goods/components/fields';
import { inputBox, outlineButton } from '@/features/admin/goods/components/styles';
import type { ShopFooter } from '@/lib/config/shop';

export const defaultFooter: ShopFooter = {
  tagline: 'Đồ dùng trong nhà, giao tận nơi.',
  supportEmail: null,
  facebookUrl: null,
  exploreTitle: 'Khám phá',
  helpTitle: 'Hỗ trợ mua hàng',
  contactTitle: 'Liên hệ',
  links: [],
};

const fields = [
  ['tagline', 'Giới thiệu ngắn', 180],
  ['supportEmail', 'Email hỗ trợ công khai', 180],
  ['facebookUrl', 'Link trang Facebook', 300],
  ['exploreTitle', 'Tên cột khám phá', 40],
  ['helpTitle', 'Tên cột hỗ trợ mua hàng', 40],
  ['contactTitle', 'Tên cột liên hệ', 40],
] as const;

export function FooterFields({ footer, onChange }: {
  footer: ShopFooter;
  onChange: (footer: ShopFooter) => void;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map(([key, label, limit]) => (
        <Field key={key} id={`footer-${key}`} label={label}>
          <input id={`footer-${key}`} type={key === 'supportEmail' ? 'email' : 'text'}
            maxLength={limit} className={inputBox} value={footer[key] ?? ''}
            onChange={(event) => onChange({ ...footer, [key]: event.target.value })} />
        </Field>
      ))}
      <fieldset className="grid gap-3 md:col-span-2">
        <legend className="mb-2 font-bold">Liên kết bổ sung</legend>
        <p>Thêm tối đa 6 liên kết. Dùng đường dẫn nội bộ như /news hoặc địa chỉ https://.</p>
        {footer.links.map((link, index) => (
          <div key={index} className="grid items-end gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <Field id={`footer-link-name-${index}`} label={`Tên liên kết ${index + 1}`}>
              <input id={`footer-link-name-${index}`} maxLength={60} className={inputBox}
                value={link.label} onChange={(event) => onChange({
                  ...footer, links: footer.links.map((item, i) => i === index ? { ...item, label: event.target.value } : item),
                })} />
            </Field>
            <Field id={`footer-link-url-${index}`} label="Địa chỉ liên kết">
              <input id={`footer-link-url-${index}`} maxLength={300} className={inputBox}
                value={link.url} onChange={(event) => onChange({
                  ...footer, links: footer.links.map((item, i) => i === index ? { ...item, url: event.target.value } : item),
                })} />
            </Field>
            <button type="button" className={outlineButton} aria-label={`Bỏ liên kết ${index + 1}`}
              onClick={() => onChange({ ...footer, links: footer.links.filter((_, i) => i !== index) })}>
              Bỏ
            </button>
          </div>
        ))}
        {footer.links.length < 6 && (
          <button type="button" className={`${outlineButton} justify-self-start`}
            onClick={() => onChange({ ...footer, links: [...footer.links, { label: '', url: '' }] })}>
            Thêm liên kết
          </button>
        )}
      </fieldset>
    </div>
  );
}
