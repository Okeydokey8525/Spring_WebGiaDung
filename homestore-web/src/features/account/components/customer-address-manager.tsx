'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { CustomerAddress } from '../model/address';

const STORAGE_KEY = 'homestore_saved_addresses';

const initialDefaultAddress: CustomerAddress = {
  id: 'addr-default-1',
  recipientName: 'Nguyễn Văn An',
  phone: '0987654321',
  province: 'Hồ Chí Minh',
  district: 'Quận 1',
  ward: 'Phường Bến Nghé',
  addressLine1: '123 Đường Lê Lợi',
  isDefault: true,
  addressType: 'HOME',
};

export function CustomerAddressManager() {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('Hồ Chí Minh');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [addressType, setAddressType] = useState<'HOME' | 'OFFICE'>('HOME');

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setAddresses(JSON.parse(stored));
      } else {
        setAddresses([initialDefaultAddress]);
        localStorage.setItem(STORAGE_KEY, JSON.stringify([initialDefaultAddress]));
      }
    } catch {
      setAddresses([initialDefaultAddress]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveAddresses = useCallback((newAddrs: CustomerAddress[]) => {
    setAddresses(newAddrs);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newAddrs));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const openCreateModal = () => {
    setEditingAddress(null);
    setRecipientName('');
    setPhone('');
    setProvince('Hồ Chí Minh');
    setDistrict('');
    setWard('');
    setAddressLine1('');
    setIsDefault(addresses.length === 0);
    setAddressType('HOME');
    setIsModalOpen(true);
  };

  const openEditModal = (addr: CustomerAddress) => {
    setEditingAddress(addr);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setProvince(addr.province);
    setDistrict(addr.district);
    setWard(addr.ward || '');
    setAddressLine1(addr.addressLine1);
    setIsDefault(addr.isDefault);
    setAddressType(addr.addressType);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let updated: CustomerAddress[];
    if (editingAddress) {
      updated = addresses.map((a) => {
        if (a.id === editingAddress.id) {
          return {
            ...a,
            recipientName: recipientName.trim(),
            phone: phone.trim(),
            province: province.trim(),
            district: district.trim(),
            ward: ward.trim() || undefined,
            addressLine1: addressLine1.trim(),
            isDefault,
            addressType,
          };
        }
        return isDefault ? { ...a, isDefault: false } : a;
      });
    } else {
      const newAddress: CustomerAddress = {
        id: `addr-${Date.now()}`,
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        province: province.trim(),
        district: district.trim(),
        ward: ward.trim() || undefined,
        addressLine1: addressLine1.trim(),
        isDefault,
        addressType,
      };

      if (isDefault) {
        updated = addresses.map((a) => ({ ...a, isDefault: false }));
        updated.push(newAddress);
      } else {
        updated = [...addresses, newAddress];
      }
    }

    saveAddresses(updated);
    setIsModalOpen(false);
  };

  const handleSetDefault = (id: string) => {
    const updated = addresses.map((a) => ({
      ...a,
      isDefault: a.id === id,
    }));
    saveAddresses(updated);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa địa chỉ này?')) return;
    const updated = addresses.filter((a) => a.id !== id);
    if (updated.length > 0 && !updated.some((a) => a.isDefault)) {
      updated[0].isDefault = true;
    }
    saveAddresses(updated);
  };

  if (!isLoaded) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <div className="text-xs text-[var(--color-muted)]">Đang tải sổ địa chỉ...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--color-muted)]">
          Đang lưu <strong className="text-[var(--color-primary)]">{addresses.length}</strong> địa chỉ nhận hàng
        </span>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 items-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)]"
        >
          + Thêm địa chỉ mới
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className={`relative flex flex-col justify-between rounded-[var(--radius-surface-large)] border p-5 transition-all ${
              addr.isDefault
                ? 'border-[var(--color-brand-hover)] bg-[var(--color-brand-soft)]/40 shadow-sm ring-1 ring-[var(--color-brand-hover)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[var(--color-primary)]">
                    {addr.recipientName}
                  </span>
                  <span className="rounded bg-[var(--color-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-muted)] border border-[var(--color-border)]">
                    {addr.addressType === 'HOME' ? '🏠 Nhà riêng' : '🏢 Văn phòng'}
                  </span>
                </div>
                {addr.isDefault && (
                  <span className="rounded-full bg-[var(--color-brand-hover)] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                    Mặc định
                  </span>
                )}
              </div>

              <div className="mt-2 text-xs font-medium text-[var(--color-muted)]">
                Điện thoại: <span className="font-semibold text-[var(--color-primary)]">{addr.phone}</span>
              </div>

              <div className="mt-2 text-xs leading-5 text-[var(--color-primary)]">
                {addr.addressLine1}
                {addr.ward ? `, ${addr.ward}` : ''}
                {`, ${addr.district}, ${addr.province}`}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-xs">
              <div>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id)}
                    className="font-semibold text-[var(--color-brand)] hover:underline"
                  >
                    Đặt làm mặc định
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openEditModal(addr)}
                  className="font-semibold text-[var(--color-primary)] hover:text-[var(--color-brand)]"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  className="font-semibold text-rose-600 hover:underline"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingAddress ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ nhận hàng'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700">Họ và tên người nhận *</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Số điện thoại liên lạc *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0987654321"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700">Tỉnh / Thành phố *</label>
                  <input
                    type="text"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="Hồ Chí Minh"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Quận / Huyện *</label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Quận 1"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Phường / Xã</label>
                <input
                  type="text"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  placeholder="Phường Bến Nghé"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Địa chỉ cụ thể (Số nhà, tên đường) *</label>
                <input
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="123 Đường Lê Lợi"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Loại địa chỉ</label>
                <div className="mt-1 flex gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="addressType"
                      value="HOME"
                      checked={addressType === 'HOME'}
                      onChange={() => setAddressType('HOME')}
                      className="text-slate-900"
                    />
                    <span>🏠 Nhà riêng</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="addressType"
                      value="OFFICE"
                      checked={addressType === 'OFFICE'}
                      onChange={() => setAddressType('OFFICE')}
                      className="text-slate-900"
                    />
                    <span>🏢 Văn phòng</span>
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 rounded text-slate-900"
                />
                <span className="font-semibold text-slate-700">Đặt làm địa chỉ nhận hàng mặc định</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
                >
                  {editingAddress ? 'Cập nhật' : 'Thêm địa chỉ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
