'use client';

import React, { useEffect, useState, useCallback } from 'react';

interface HomepageSectionConfig {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  sortOrder: number;
}

const STORAGE_KEY = 'homestore_homepage_sections';

const defaultSections: HomepageSectionConfig[] = [
  {
    id: 'hero_slider',
    title: 'Hero Banner Slider',
    description: 'Slider quảng cáo lớn đầu trang chủ hiển thị các chương trình khuyến mãi nổi bật.',
    enabled: true,
    sortOrder: 1,
  },
  {
    id: 'featured_categories',
    title: 'Danh mục Sản phẩm Nổi bật',
    description: 'Lưới các nhóm ngành hàng gia dụng chính (Nhà bếp, Đời sống, Thiết bị điện, Tiện ích).',
    enabled: true,
    sortOrder: 2,
  },
  {
    id: 'featured_products',
    title: 'Sản phẩm Bán chạy & Khuyên dùng',
    description: 'Danh sách các sản phẩm đang được ưa chuộng nhất với mức giá và đánh giá cao.',
    enabled: true,
    sortOrder: 3,
  },
  {
    id: 'mid_promo_banner',
    title: 'Banner Khuyến mãi Giữa trang',
    description: 'Banner thông báo ưu đãi flash sale hoặc miễn phí vận chuyển toàn quốc.',
    enabled: true,
    sortOrder: 4,
  },
  {
    id: 'value_propositions',
    title: 'Khối Cam kết Chất lượng',
    description: '4 trụ cột dịch vụ: 100% Chính hãng, Giao hàng siêu tốc, Đổi trả 7 ngày, Hỗ trợ 24/7.',
    enabled: true,
    sortOrder: 5,
  },
];

export function AdminHomepageSectionsManager() {
  const [sections, setSections] = useState<HomepageSectionConfig[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSections(JSON.parse(stored));
      } else {
        setSections(defaultSections);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSections));
      }
    } catch {
      setSections(defaultSections);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveSections = useCallback((newSecs: HomepageSectionConfig[]) => {
    setSections(newSecs);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSecs));
      setFeedback('Đã cập nhật cấu hình Trang chủ thành công!');
      setTimeout(() => setFeedback(null), 2500);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggle = (id: string) => {
    const updated = sections.map((s) =>
      s.id === id ? { ...s, enabled: !s.enabled } : s
    );
    saveSections(updated);
  };

  if (!isLoaded) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <div className="text-xs text-slate-500">Đang tải cấu hình trang chủ...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          Các khối giao diện trên Trang chủ Storefront ({sections.length})
        </div>

        <div className="divide-y divide-slate-100">
          {sections.map((section, idx) => (
            <div
              key={section.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/60 transition-colors"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600">
                  {idx + 1}
                </span>
                <div>
                  <div className="font-semibold text-xs text-slate-800">
                    {section.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 max-w-xl">
                    {section.description}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleToggle(section.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    section.enabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {section.enabled ? '✓ Đang hiển thị' : '✕ Đã ẩn'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
