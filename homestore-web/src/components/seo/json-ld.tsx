import React from 'react';

/** Dữ liệu viết riêng cho Google. Đổi dấu < để chữ do shop nhập không thoát ra khỏi thẻ script. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          '@context': 'https://schema.org',
          ...data,
        }).replace(/</g, '\\u003c'),
      }}
    />
  );
}
