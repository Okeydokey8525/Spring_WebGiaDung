import React from 'react';
import { ChatIcon, PhoneIcon } from '@/components/layout/site-icons';
import {
  callButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { callHref, formatPhone, zaloHref } from '../model/order-words';

export function ContactButtons({ phone }: { phone: string }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <a href={callHref(phone)} className={`${callButton} grow sm:grow-0`}>
        <PhoneIcon width={22} height={22} />
        Gọi {formatPhone(phone)}
      </a>
      <a
        href={zaloHref(phone)}
        target="_blank"
        rel="noreferrer"
        className={`${outlineButton} grow bg-white sm:grow-0`}
      >
        <ChatIcon width={22} height={22} />
        Nhắn Zalo
      </a>
    </div>
  );
}
