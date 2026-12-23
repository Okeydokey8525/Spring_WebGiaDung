import React from 'react';
import Link from 'next/link';
import { ContactButtons } from '@/components/layout/contact-buttons';
import type { ShopContact } from '@/lib/config/shop';

export function CatalogEmptyState({
  title,
  hint,
  action,
  contact,
  headingLevel: Heading = 'h2',
}: {
  title: string;
  hint: string;
  action: { href: string; label: string };
  contact: ShopContact;
  headingLevel?: 'h1' | 'h2';
}) {
  return (
    <div className="rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-5 lg:p-8">
      <Heading className="text-balance font-editorial text-[27px] font-bold leading-[1.1] text-[var(--color-brand)] lg:text-[34px]">
        {title}
      </Heading>
      <p className="mt-2 max-w-[56ch]">{hint}</p>
      <div className="mt-5 flex flex-col gap-2.5 sm:max-w-md">
        <Link
          href={action.href}
          className="flex min-h-14 items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] bg-white px-5 font-bold text-[var(--color-brand)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]"
        >
          {action.label}
        </Link>
        <ContactButtons contact={contact} />
      </div>
    </div>
  );
}
