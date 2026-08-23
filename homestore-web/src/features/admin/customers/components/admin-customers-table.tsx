'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { AdminCustomer } from '../data/admin-customer-api';
import { fetchAdminCustomers, updateAdminCustomerStatus } from '../data/admin-customer-api';
import { formatVND } from '@/lib/format-currency';

export function AdminCustomersTable() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'CUSTOMER' | 'ADMIN'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  const loadCustomers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchAdminCustomers();
      setCustomers(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleToggleStatus = async (customer: AdminCustomer) => {
    const actionName = customer.active ? 'khóa' : 'mở khóa';
    if (!confirm(`Bạn có chắc muốn ${actionName} tài khoản của "${customer.fullName}" (${customer.email})?`)) return;

    try {
      await updateAdminCustomerStatus(customer.id, !customer.active);
      await loadCustomers();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : `Không thể ${actionName} tài khoản`);
    }
  };

  const filtered = customers.filter((c) => {
    if (roleFilter !== 'ALL' && c.role !== roleFilter) return false;
    if (statusFilter === 'ACTIVE' && !c.active) return false;
    if (statusFilter === 'INACTIVE' && c.active) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Tìm theo tên hoặc email khách hàng..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | 'CUSTOMER' | 'ADMIN')}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-slate-900"
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="CUSTOMER">Khách hàng (CUSTOMER)</option>
            <option value="ADMIN">Quản trị viên (ADMIN)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-slate-900"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="INACTIVE">Đã khóa</option>
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Tổng cộng: <strong className="text-slate-900">{filtered.length}</strong> người dùng
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Khách hàng / Email</th>
                <th className="px-4 py-3.5">Vai trò</th>
                <th className="px-4 py-3.5 text-center">Đơn hàng</th>
                <th className="px-4 py-3.5">Tổng chi tiêu</th>
                <th className="px-4 py-3.5">Ngày tham gia</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Đang tải danh sách khách hàng...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Không tìm thấy khách hàng nào.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-slate-500">#{customer.id}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800">{customer.fullName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{customer.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          customer.role === 'ADMIN'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {customer.role === 'ADMIN' ? '👑 ADMIN' : 'CUSTOMER'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-800">
                      {customer.totalOrders}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-slate-900">
                      {formatVND(customer.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 text-[11px]">
                      {new Date(customer.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3.5">
                      {customer.active ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                          Hoạt động
                        </span>
                      ) : (
                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 border border-rose-200">
                          Đã khóa
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {customer.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(customer)}
                          className={`inline-flex items-center rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            customer.active
                              ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {customer.active ? 'Khóa tài khoản' : 'Mở khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
