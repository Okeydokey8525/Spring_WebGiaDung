'use client';

import React, { useEffect, useState, useCallback } from 'react';

export interface StoreSettings {
  storeName: string;
  slogan: string;
  taxNumber: string;
  businessLicense: string;
  hotline: string;
  supportEmail: string;
  address: string;
  workingHours: string;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  returnDays: number;
}

const STORAGE_KEY = 'homestore_store_settings';

const defaultSettings: StoreSettings = {
  storeName: 'Gia Dụng Trâm Ank',
  slogan: 'Nâng tầm không gian sống cho mọi gia đình Việt',
  taxNumber: '0316889999',
  businessLicense: '0316889999 cấp ngày 15/01/2021 tại Sở KH&ĐT TP.HCM',
  hotline: '1900 6868 (8:00 - 21:00)',
  supportEmail: 'cskh@homestore.vn',
  address: 'Số 123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
  workingHours: 'Thứ 2 - Chủ Nhật: 08:00 - 21:30',
  freeShippingThreshold: 500000,
  defaultShippingFee: 30000,
  returnDays: 7,
};

export function AdminStoreSettingsForm() {
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'GENERAL' | 'CONTACT' | 'SHIPPING'
  >('GENERAL');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSettings(JSON.parse(stored));
      } else {
        setSettings(defaultSettings);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSettings));
      }
    } catch {
      setSettings(defaultSettings);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const handleSave = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setIsSaving(true);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        setFeedback('Đã lưu cấu hình cửa hàng thành công!');
        setTimeout(() => setFeedback(null), 3000);
      } finally {
        setIsSaving(false);
      }
    },
    [settings]
  );

  if (!isLoaded) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">
        Đang tải cài đặt hệ thống...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('GENERAL')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'GENERAL'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Thông tin Cửa hàng
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('CONTACT')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'CONTACT'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Liên hệ & Showroom
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('SHIPPING')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'SHIPPING'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Chính sách Giao nhận & Đổi trả
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 text-xs"
      >
        {activeTab === 'GENERAL' && (
          <div className="space-y-4 max-w-xl">
            <div>
              <label className="block font-bold text-slate-700">
                Tên thương hiệu / Cửa hàng *
              </label>
              <input
                type="text"
                required
                value={settings.storeName}
                onChange={(e) =>
                  setSettings({ ...settings, storeName: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700">
                Slogan / Thông điệp thương hiệu
              </label>
              <input
                type="text"
                value={settings.slogan}
                onChange={(e) =>
                  setSettings({ ...settings, slogan: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700">
                  Mã số thuế (MST)
                </label>
                <input
                  type="text"
                  value={settings.taxNumber}
                  onChange={(e) =>
                    setSettings({ ...settings, taxNumber: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">
                  Giấy phép ĐKKD
                </label>
                <input
                  type="text"
                  value={settings.businessLicense}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      businessLicense: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'CONTACT' && (
          <div className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700">
                  Hotline hỗ trợ *
                </label>
                <input
                  type="text"
                  required
                  value={settings.hotline}
                  onChange={(e) =>
                    setSettings({ ...settings, hotline: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700">
                  Email chăm sóc khách hàng *
                </label>
                <input
                  type="email"
                  required
                  value={settings.supportEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, supportEmail: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700">
                Địa chỉ Showroom / Trụ sở chính *
              </label>
              <input
                type="text"
                required
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700">
                Giờ mở cửa đón khách
              </label>
              <input
                type="text"
                value={settings.workingHours}
                onChange={(e) =>
                  setSettings({ ...settings, workingHours: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>
          </div>
        )}

        {activeTab === 'SHIPPING' && (
          <div className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700">
                  Mức miễn phí vận chuyển (VND) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={10000}
                  value={settings.freeShippingThreshold}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
                />
                <span className="text-[10px] text-slate-400">
                  Đơn hàng đạt mức này sẽ tự động được miễn phí ship.
                </span>
              </div>
              <div>
                <label className="block font-bold text-slate-700">
                  Phí ship tiêu chuẩn (VND) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={5000}
                  value={settings.defaultShippingFee}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultShippingFee: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
                />
                <span className="text-[10px] text-slate-400">
                  Áp dụng cho đơn hàng dưới mức miễn phí.
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700">
                Thời hạn đổi trả miễn phí (Số ngày) *
              </label>
              <input
                type="number"
                required
                min={1}
                max={60}
                value={settings.returnDays}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    returnDays: Number(e.target.value),
                  })
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
              />
              <span className="text-[10px] text-slate-400">
                Khách hàng được đổi mới miễn phí nếu lỗi do nhà sản xuất.
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-6 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>
      </form>
    </div>
  );
}
