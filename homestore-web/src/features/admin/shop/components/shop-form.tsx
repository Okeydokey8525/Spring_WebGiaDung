'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Picture } from '@/features/admin/banners/model/banner-draft';
import { Field } from '@/features/admin/goods/components/fields';
import {
  inputBox,
  mainButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import type { ShopFooter } from '@/lib/config/shop';
import {
  type SaveShop,
  saveShopSettings,
  type ShopSettings,
  uploadTransferQr,
} from '../data/shop-api';
import { QrSlot } from './qr-slot';
import { FooterFields, defaultFooter } from './footer-fields';

type Words = Omit<SaveShop, 'transferQrUrl' | 'promises' | 'footer'>;

const wordsOf = (shop: ShopSettings): Words => ({
  phone: shop.phone,
  zalo: shop.zalo,
  messengerUrl: shop.messengerUrl,
  address: shop.address,
  openingHours: shop.openingHours,
  ownerName: shop.ownerName,
  taxCode: shop.taxCode,
  bankName: shop.bankName,
  bankAccountNumber: shop.bankAccountNumber,
  bankAccountName: shop.bankAccountName,
});

const pictureOf = ({ transferQrUrl: url }: ShopSettings): Picture | null =>
  url ? { src: url, url, position: 50 } : null;

const heading =
  'font-editorial text-[26px] font-extrabold leading-tight text-[var(--color-brand)]';

/** Ô nào để trống thì web không hiện dòng đó. */
export function ShopForm({
  shop,
  onSaved,
}: {
  shop: ShopSettings;
  onSaved: (shop: ShopSettings) => void;
}) {
  const [words, setWords] = useState(() => wordsOf(shop));
  const [footer, setFooter] = useState<ShopFooter>(() => shop.footer ?? defaultFooter);
  const [qr, setQr] = useState(() => pictureOf(shop));
  const [paymentPassword, setPaymentPassword] = useState('');
  const editingPayment = qr?.file !== undefined ||
    (qr?.url ?? null) !== shop.transferQrUrl ||
    (words.bankName?.trim() || null) !== shop.bankName ||
    (words.bankAccountNumber?.trim() || null) !== shop.bankAccountNumber ||
    (words.bankAccountName?.trim() || null) !== shop.bankAccountName;
  const [promises, setPromises] = useState(() => shop.promises.join('\n'));
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean }>();
  const isRunning = useRef(false);
  const opened = useRef<string[]>([]);

  useEffect(() => {
    const previews = opened.current;
    return () => previews.forEach((src) => URL.revokeObjectURL(src));
  }, []);

  const field = (
    name: keyof Words,
    label: string,
    maxLength: number,
    more: React.InputHTMLAttributes<HTMLInputElement> & { hint?: string } = {}
  ) => {
    const { hint, ...props } = more;
    return (
      <Field id={`shop-${name}`} label={label} hint={hint}>
        <input
          id={`shop-${name}`}
          type="text"
          autoComplete="off"
          maxLength={maxLength}
          value={words[name] ?? ''}
          aria-describedby={hint ? `shop-${name}-ghi-chu` : undefined}
          onChange={(event) => {
            setMessage(undefined);
            setWords({ ...words, [name]: event.target.value });
          }}
          className={inputBox}
          {...props}
        />
      </Field>
    );
  };

  const save = async () => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setMessage(undefined);
    try {
      if (editingPayment && !paymentPassword) {
        throw new AdminError('Nhập mật khẩu hiện tại để xác nhận thay đổi thông tin nhận tiền.');
      }
      let transferQrUrl = qr?.url ?? null;
      if (qr?.file) {
        transferQrUrl = (await uploadTransferQr(qr.file)).url;
        // Lưu chữ mà lỗi thì lần sau khỏi gửi lại ảnh.
        setQr({ src: qr.src, url: transferQrUrl, position: 50 });
      }
      const saved = await saveShopSettings({
        ...words,
        footer,
        transferQrUrl,
        paymentPassword: editingPayment ? paymentPassword : undefined,
        promises: promises.split('\n').filter((line) => line.trim()),
      });
      setWords(wordsOf(saved));
      setFooter(saved.footer ?? defaultFooter);
      setQr(pictureOf(saved));
      setPaymentPassword('');
      setPromises(saved.promises.join('\n'));
      onSaved(saved);
      setMessage({ text: 'Đã lưu. Khách mở web là thấy.', isError: false });
    } catch (cause) {
      setMessage({
        text:
          cause instanceof AdminError
            ? cause.message
            : 'Chưa lưu được. Bấm lại giúp shop.',
        isError: true,
      });
    }
    isRunning.current = false;
    setIsBusy(false);
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid gap-10"
    >
      <section className="grid gap-5">
        <div>
          <h2 className={heading}>Khách thấy trên web</h2>
          <p className="mt-1">Ô nào để trống thì web không hiện dòng đó.</p>
        </div>
        {field('phone', 'Số điện thoại', 30, {
          type: 'tel',
          hint: 'Có số thì nút Gọi shop hiện khắp trang.',
        })}
        <div>
          {field('zalo', 'Số Zalo', 30, {
            type: 'tel',
            hint: 'Có số thì nút Nhắn Zalo hiện khắp trang.',
          })}
          {words.phone && !words.zalo && (
            <button
              type="button"
              onClick={() => setWords({ ...words, zalo: words.phone })}
              className={`${outlineButton} mt-2`}
            >
              Zalo dùng số ở trên
            </button>
          )}
        </div>
        {field('messengerUrl', 'Trang Facebook', 300, {
          inputMode: 'url',
          hint: 'Dán link trang Facebook của shop thì khách nhắn Messenger được từ nút Hỗ trợ.',
        })}
        {field('address', 'Địa chỉ shop', 200)}
        {field('openingHours', 'Giờ bán', 100, {
          hint: 'Ví dụ: 7 giờ sáng đến 8 giờ tối, cả tuần.',
        })}
        {field('ownerName', 'Tên chủ shop', 100)}
        {field('taxCode', 'Mã số thuế', 20)}
        <Field
          id="shop-cam-ket"
          label="Shop cam kết"
          hint="Mỗi dòng một điều, nhiều nhất 6 dòng. Hiện ở mọi trang món, nên chỉ ghi điều shop làm được."
        >
          <textarea
            id="shop-cam-ket"
            rows={4}
            maxLength={800}
            value={promises}
            aria-describedby="shop-cam-ket-ghi-chu"
            onChange={(event) => {
              setMessage(undefined);
              setPromises(event.target.value);
            }}
            className={`${inputBox} py-3`}
          />
        </Field>
      </section>

      <section id="chan-trang" className="grid scroll-mt-6 gap-5">
        <div>
          <h2 className={heading}>Chân trang và liên hệ trong thư</h2>
          <p className="mt-1">Chân trang dùng số điện thoại, địa chỉ, Zalo và giờ bán đã nhập ở trên.</p>
        </div>
        <FooterFields footer={footer} onChange={(updated) => {
          setMessage(undefined);
          setFooter(updated);
        }} />
      </section>

      <section id="nhan-chuyen-khoan" className="grid scroll-mt-6 gap-5">
        <div>
          <h2 className={heading}>Nhận chuyển khoản</h2>
          <p className="mt-1">
            Chỉ khách chọn chuyển khoản mới thấy, sau khi shop báo phí ship và
            chốt đơn.
          </p>
        </div>
        <QrSlot
          picture={qr}
          onPick={(file) => {
            const src = URL.createObjectURL(file);
            opened.current.push(src);
            setMessage(undefined);
            setQr({ src, file, position: 50 });
          }}
          onRemove={() => {
            setMessage(undefined);
            setQr(null);
          }}
        />
        {field('bankName', 'Ngân hàng', 60)}
        {field('bankAccountNumber', 'Số tài khoản', 30)}
        {field('bankAccountName', 'Tên chủ tài khoản', 100)}
        {editingPayment && (
          <Field id="shop-confirm-payment" label="Xác nhận mật khẩu chủ shop">
            <input id="shop-confirm-payment" type="password" autoComplete="current-password"
              maxLength={72} className={inputBox} value={paymentPassword}
              onChange={(event) => setPaymentPassword(event.target.value)} />
          </Field>
        )}
      </section>

      <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-brand-soft)] bg-white pb-[env(safe-area-inset-bottom)] lg:left-[17rem]">
        <div className="max-w-[46rem] px-4 py-2.5 lg:px-8">
          <p
            role={message?.isError ? 'alert' : 'status'}
            className={`mb-2.5 rounded-[var(--radius-control)] px-3.5 py-2 font-medium empty:hidden ${message?.isError ? 'bg-[var(--color-accent-warm)]' : 'bg-[var(--color-brand-soft)]'}`}
          >
            {message?.text}
          </p>
          <button
            type="submit"
            aria-disabled={isBusy}
            className={`${mainButton} w-full`}
          >
            {isBusy ? 'Đang lưu…' : 'Lưu thông tin'}
          </button>
        </div>
      </div>
    </form>
  );
}
