import React from 'react';
import { ContactButtons } from '@/components/layout/contact-buttons';
import { Container } from '@/components/ui';
import type { ShopContact } from '@/lib/config/shop';

/** Ẩn cả khối khi shop chưa có số gọi lẫn Zalo. */
export function ContactBand({ contact }: { contact: ShopContact }) {
  if (!contact.callHref && !contact.zaloHref) return null;

  return (
    <section className="bg-[var(--color-accent-warm)] py-[26px]">
      <Container className="lg:flex lg:items-center lg:justify-between lg:gap-8">
        <div>
          <h2 className="font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
            {contact.callHref
              ? 'Cần hỏi thì gọi shop'
              : 'Cần hỏi thì nhắn shop'}
          </h2>
          <p className="mt-2 max-w-[50ch]">
            Shop báo phí ship trước khi gửi hàng, nhận hàng rồi mới trả tiền
            cũng được.
          </p>
        </div>
        <ContactButtons
          contact={contact}
          className="mt-4 lg:mt-0"
          itemClassName="lg:min-w-[190px]"
        />
      </Container>
    </section>
  );
}
