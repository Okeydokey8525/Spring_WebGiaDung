'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { InventoryItemResponse, InventoryStatus } from '../data/admin-inventory-api';
import {
  fetchAdminInventory,
  adjustAdminStock,
  updateAdminInventory,
} from '../data/admin-inventory-api';

export function AdminInventoryTable() {
  const [items, setItems] = useState<InventoryItemResponse[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InventoryStatus>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Quick adjust modal state
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustItem, setAdjustItem] = useState<InventoryItemResponse | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(0);
  const [adjustType, setAdjustType] = useState<'IN' | 'OUT'>('IN');
  const [adjustAmount, setAdjustAmount] = useState<number>(1);

  // Full config modal state
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [configItem, setConfigItem] = useState<InventoryItemResponse | null>(null);
  const [cfgOnHand, setCfgOnHand] = useState<number>(0);
  const [cfgReserved, setCfgReserved] = useState<number>(0);
  const [cfgThreshold, setCfgThreshold] = useState<number>(5);
  const [cfgBackorder, setCfgBackorder] = useState<boolean>(false);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadInventory = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchAdminInventory();
      setItems(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  // KPI calculations
  const totalAvailable = items.reduce((sum, item) => sum + (item.availableQuantity || 0), 0);
  const totalReserved = items.reduce((sum, item) => sum + (item.reservedQuantity || 0), 0);
  const lowStockCount = items.filter(
    (item) => item.status === 'LOW_STOCK' || item.status === 'OUT_OF_STOCK'
  ).length;

  const openAdjustModal = (item: InventoryItemResponse) => {
    setAdjustItem(item);
    setAdjustType('IN');
    setAdjustAmount(1);
    setFeedback(null);
    setIsAdjustModalOpen(true);
  };

  const openConfigModal = (item: InventoryItemResponse) => {
    setConfigItem(item);
    setCfgOnHand(item.quantityOnHand);
    setCfgReserved(item.reservedQuantity);
    setCfgThreshold(item.lowStockThreshold);
    setCfgBackorder(item.allowBackorder);
    setFeedback(null);
    setIsConfigModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || adjustAmount <= 0) return;

    const delta = adjustType === 'IN' ? adjustAmount : -adjustAmount;

    try {
      setIsSaving(true);
      setFeedback(null);
      await adjustAdminStock(adjustItem.variantId, delta);
      setFeedback({
        type: 'success',
        message: `Đã ${adjustType === 'IN' ? 'nhập' : 'xuất'} kho ${adjustAmount} sản phẩm thành công!`,
      });
      await loadInventory();
      setTimeout(() => setIsAdjustModalOpen(false), 700);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi điều chỉnh tồn kho',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configItem) return;

    try {
      setIsSaving(true);
      setFeedback(null);
      await updateAdminInventory(configItem.variantId, {
        quantityOnHand: cfgOnHand,
        reservedQuantity: cfgReserved,
        lowStockThreshold: cfgThreshold,
        allowBackorder: cfgBackorder,
      });
      setFeedback({
        type: 'success',
        message: 'Cập nhật cấu hình tồn kho thành công!',
      });
      await loadInventory();
      setTimeout(() => setIsConfigModalOpen(false), 700);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi cập nhật cấu hình',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const filtered = items.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return item.sku.toLowerCase().includes(q) || String(item.variantId).includes(q);
  });

  return (
    <div className="space-y-6">
      {/* 3 Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Tổng hàng Khả dụng bán
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600 font-mono">
            {totalAvailable.toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Sẵn sàng để xuất đơn hàng</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Tổng Đã giữ cho đơn
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-600 font-mono">
            {totalReserved.toLocaleString('vi-VN')}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Đang chờ đóng gói / giao hàng</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Cảnh báo Tồn thấp & Hết hàng
          </p>
          <p className="mt-2 text-2xl font-bold text-rose-600 font-mono">
            {lowStockCount} <span className="text-xs font-normal text-slate-500">mã SKU</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Cần bổ sung nhập hàng sớm</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Tìm theo mã SKU hoặc Variant ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | InventoryStatus)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-slate-900"
          >
            <option value="ALL">Tất cả trạng thái tồn</option>
            <option value="IN_STOCK">Còn hàng (IN_STOCK)</option>
            <option value="LOW_STOCK">Sắp hết hàng (LOW_STOCK)</option>
            <option value="OUT_OF_STOCK">Hết hàng (OUT_OF_STOCK)</option>
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Tổng cộng: <strong className="text-slate-900">{filtered.length}</strong> biến thể
        </span>
      </div>

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Mã SKU</th>
                <th className="px-4 py-3.5 text-center">Tồn thực tế</th>
                <th className="px-4 py-3.5 text-center">Đã giữ</th>
                <th className="px-4 py-3.5 text-center">Khả dụng</th>
                <th className="px-4 py-3.5 text-center">Ngưỡng cảnh báo</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5">Cập nhật gần nhất</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Đang tải dữ liệu tồn kho...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Không tìm thấy dữ liệu tồn kho phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-slate-900">{item.sku}</div>
                      <div className="text-[10px] text-slate-400">Variant #{item.variantId}</div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-800">
                      {item.quantityOnHand}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-amber-600 font-semibold">
                      {item.reservedQuantity}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-emerald-600 text-sm">
                      {item.availableQuantity}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-slate-500">
                      {item.lowStockThreshold}
                    </td>
                    <td className="px-4 py-3.5">
                      {item.status === 'IN_STOCK' ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          Còn hàng
                        </span>
                      ) : item.status === 'LOW_STOCK' ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                          Sắp hết
                        </span>
                      ) : (
                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                          Hết hàng
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 text-[11px]">
                      {new Date(item.updatedAt || item.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openAdjustModal(item)}
                        className="inline-flex items-center rounded bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                      >
                        ± Nhập / Xuất
                      </button>
                      <button
                        type="button"
                        onClick={() => openConfigModal(item)}
                        className="inline-flex items-center rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Cấu hình
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Quick Adjust Stock */}
      {isAdjustModalOpen && adjustItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Điều chỉnh Tồn kho: <span className="font-mono text-blue-600">{adjustItem.sku}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAdjustModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            {feedback && (
              <div
                className={`rounded-lg p-3 text-xs font-semibold ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-rose-50 text-rose-800'
                }`}
              >
                {feedback.message}
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="adjustType"
                    value="IN"
                    checked={adjustType === 'IN'}
                    onChange={() => setAdjustType('IN')}
                    className="text-slate-900"
                  />
                  <span className="font-bold text-emerald-700">🟢 Nhập thêm vào kho (+)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="adjustType"
                    value="OUT"
                    checked={adjustType === 'OUT'}
                    onChange={() => setAdjustType('OUT')}
                    className="text-slate-900"
                  />
                  <span className="font-bold text-rose-700">🔴 Xuất bớt khỏi kho (-)</span>
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Số lượng điều chỉnh *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(Math.max(1, Number(e.target.value)))}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono text-lg font-bold outline-none focus:border-slate-900"
                />
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600 space-y-1">
                <div>Tồn hiện tại: <strong>{adjustItem.quantityOnHand}</strong></div>
                <div>
                  Tồn dự kiến sau khi lưu:{' '}
                  <strong className="text-blue-600">
                    {adjustType === 'IN'
                      ? adjustItem.quantityOnHand + adjustAmount
                      : Math.max(0, adjustItem.quantityOnHand - adjustAmount)}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {isSaving ? 'Đang xử lý...' : 'Xác nhận điều chỉnh'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Full Config */}
      {isConfigModalOpen && configItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Cấu hình Tồn kho: <span className="font-mono text-blue-600">{configItem.sku}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsConfigModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            {feedback && (
              <div
                className={`rounded-lg p-3 text-xs font-semibold ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-rose-50 text-rose-800'
                }`}
              >
                {feedback.message}
              </div>
            )}

            <form onSubmit={handleConfigSubmit} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700">Tồn thực tế trong kho *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={cfgOnHand}
                  onChange={(e) => setCfgOnHand(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Số lượng đang giữ (Reserved)</label>
                <input
                  type="number"
                  min={0}
                  value={cfgReserved}
                  onChange={(e) => setCfgReserved(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Ngưỡng cảnh báo sắp hết (Threshold) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={cfgThreshold}
                  onChange={(e) => setCfgThreshold(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-xs outline-none focus:border-slate-900"
                />
              </div>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={cfgBackorder}
                  onChange={(e) => setCfgBackorder(e.target.checked)}
                  className="h-4 w-4 rounded text-slate-900"
                />
                <span className="font-semibold text-slate-700">Cho phép đặt hàng trước khi hết hàng (Backorder)</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsConfigModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu cấu hình'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
