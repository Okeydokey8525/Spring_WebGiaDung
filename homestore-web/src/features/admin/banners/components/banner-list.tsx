'use client';

import React from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing } from '@/features/admin/goods/components/styles';
import { pictureAt } from '@/lib/picture-size';
import {
  type Banner,
  type BannerStatus,
  fetchBanners,
} from '../data/banner-api';
import { showingTime } from '../model/banner-draft';

/** Khớp với BannerService.MAX_SHOWING ở máy chủ. */
const MAX_SHOWING = 3;

const groups: { status: BannerStatus; title: string }[] = [
  { status: 'SHOWING', title: 'Đang hiện' },
  { status: 'COMING', title: 'Sắp hiện' },
  { status: 'ENDED', title: 'Đã hết ngày' },
];

export function BannerList() {
  return (
    <LoadGate load={fetchBanners}>
      {(banners) =>
        banners.length === 0 ? (
          <p className="py-6 text-lg">
            Chưa có banner nào. Trang chủ đang mở đầu bằng các ô danh mục.
          </p>
        ) : (
          groups.map(({ status, title }) => {
            const rows = banners.filter((banner) => banner.status === status);
            if (rows.length === 0) return null;
            return (
              <section key={status} className="mt-7 max-w-3xl">
                <h2 className="font-editorial text-2xl font-extrabold text-[var(--color-brand)]">
                  {title}
                </h2>
                {status === 'SHOWING' && rows.length > MAX_SHOWING && (
                  <p className="mt-1">
                    Trang chủ chỉ đủ chỗ cho {MAX_SHOWING} banner mới nhất.
                  </p>
                )}
                <ul>
                  {rows.map((banner, index) => (
                    <Row
                      key={banner.id}
                      banner={banner}
                      isWaiting={status === 'SHOWING' && index >= MAX_SHOWING}
                    />
                  ))}
                </ul>
              </section>
            );
          })
        )
      }
    </LoadGate>
  );
}

function Row({ banner, isWaiting }: { banner: Banner; isWaiting: boolean }) {
  return (
    <li className="border-b-2 border-[var(--color-brand-soft)] py-3">
      <Link
        href={`/admin/banners/${banner.id}`}
        className={`flex items-center gap-3.5 rounded-[var(--radius-control)] ${focusRing}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pictureAt(banner.phoneImageUrl, 200)}
          alt=""
          width={112}
          height={84}
          loading="lazy"
          className="aspect-[4/3] w-28 shrink-0 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-lg font-bold leading-snug">
            {banner.title}
          </span>
          <span className="block">
            {showingTime(banner.startsOn, banner.endsOn)}
          </span>
          <span className="block text-[15px] text-[var(--color-muted)]">
            Mở:{' '}
            {banner.linkName ??
              (banner.opensDiscounts ? 'Hàng đang giảm giá' : 'Tất cả các món')}
          </span>
          {isWaiting && (
            <span className="block text-[15px] font-bold text-[var(--color-price)]">
              Chưa hiện vì hết chỗ
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
