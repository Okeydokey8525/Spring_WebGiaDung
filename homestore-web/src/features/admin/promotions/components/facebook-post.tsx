'use client';

import React, { useId, useState } from 'react';
import {
  inputBox,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { DISCOUNTS_HREF } from '@/features/catalog/model/product-filter';
import type { Promotion } from '../data/promotion-api';
import { facebookPost } from '../model/promotion-draft';

/** Web chạy thử trên máy thì chưa có địa chỉ cho khách mở, nên bài không kèm link. */
function shopLink(): string {
  const { hostname, origin } = window.location;
  return hostname === 'localhost' || /^[\d.]+$/.test(hostname)
    ? ''
    : `${origin}${DISCOUNTS_HREF}`;
}

export function FacebookPost({ promotion }: { promotion: Promotion }) {
  const id = useId();
  const [post, setPost] = useState('');
  const [message, setMessage] = useState('');

  const copy = async () => {
    const text = facebookPost(promotion, shopLink());
    setPost(text);
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Đã chép. Mở Facebook rồi dán vào bài đăng.');
    } catch {
      setMessage('Máy chưa chép được. Giữ tay vào chữ bên dưới để chép.');
    }
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={copy}
        className={`${outlineButton} w-full sm:w-auto`}
      >
        Chép bài đăng Facebook
      </button>
      <p role="status" className="mt-2 font-medium empty:hidden">
        {message}
      </p>
      {post && (
        <>
          <label htmlFor={id} className="sr-only">
            Bài đăng Facebook
          </label>
          <textarea
            id={id}
            readOnly
            value={post}
            rows={Math.min(post.split('\n').length + 2, 12)}
            className={`${inputBox} mt-2 py-3`}
          />
        </>
      )}
    </div>
  );
}
