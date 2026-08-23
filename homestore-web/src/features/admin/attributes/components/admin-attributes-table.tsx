'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { AttributeResponse, AttributeValueResponse } from '../data/admin-attribute-api';
import {
  fetchAdminAttributes,
  createAdminAttribute,
  updateAdminAttribute,
  deleteAdminAttribute,
  createAdminAttributeValue,
  deleteAdminAttributeValue,
} from '../data/admin-attribute-api';

export function AdminAttributesTable() {
  const [attributes, setAttributes] = useState<AttributeResponse[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal Attribute Form state
  const [isAttrModalOpen, setIsAttrModalOpen] = useState(false);
  const [editingAttr, setEditingAttr] = useState<AttributeResponse | null>(null);
  const [attrName, setAttrName] = useState('');
  const [attrSlug, setAttrSlug] = useState('');
  const [attrDesc, setAttrDesc] = useState('');

  // Modal Values Manager state
  const [isValueModalOpen, setIsValueModalOpen] = useState(false);
  const [selectedAttrForValues, setSelectedAttrForValues] = useState<AttributeResponse | null>(null);
  const [newValueText, setNewValueText] = useState('');
  const [newValueSlug, setNewValueSlug] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadAttributes = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchAdminAttributes();
      setAttributes(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttributes();
  }, [loadAttributes]);

  const openCreateAttrModal = () => {
    setEditingAttr(null);
    setAttrName('');
    setAttrSlug('');
    setAttrDesc('');
    setFeedback(null);
    setIsAttrModalOpen(true);
  };

  const openEditAttrModal = (attr: AttributeResponse) => {
    setEditingAttr(attr);
    setAttrName(attr.name);
    setAttrSlug(attr.slug);
    setAttrDesc(attr.description || '');
    setFeedback(null);
    setIsAttrModalOpen(true);
  };

  const openValuesModal = (attr: AttributeResponse) => {
    setSelectedAttrForValues(attr);
    setNewValueText('');
    setNewValueSlug('');
    setFeedback(null);
    setIsValueModalOpen(true);
  };

  const handleAttrFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      setFeedback(null);

      if (editingAttr) {
        await updateAdminAttribute(editingAttr.id, {
          name: attrName.trim(),
          slug: attrSlug.trim(),
          description: attrDesc.trim() || undefined,
        });
        setFeedback({ type: 'success', message: 'Cập nhật thuộc tính thành công!' });
      } else {
        await createAdminAttribute({
          name: attrName.trim(),
          slug: attrSlug.trim(),
          description: attrDesc.trim() || undefined,
        });
        setFeedback({ type: 'success', message: 'Tạo thuộc tính mới thành công!' });
      }

      await loadAttributes();
      setTimeout(() => {
        setIsAttrModalOpen(false);
      }, 700);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi lưu thuộc tính',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAttr = async (attr: AttributeResponse) => {
    if (!confirm(`Bạn có chắc muốn xóa thuộc tính "${attr.name}"?`)) return;
    try {
      await deleteAdminAttribute(attr.id);
      await loadAttributes();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Không thể xóa thuộc tính');
    }
  };

  const handleAddValue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAttrForValues || !newValueText.trim()) return;

    try {
      setIsSaving(true);
      setFeedback(null);

      const created = await createAdminAttributeValue(selectedAttrForValues.id, {
        value: newValueText.trim(),
        slug: newValueSlug.trim() || newValueText.trim().toLowerCase().replace(/[^a-z0-9]/g, '-'),
      });

      const updatedValues = [...(selectedAttrForValues.values || []), created];
      const updatedAttr = { ...selectedAttrForValues, values: updatedValues };
      setSelectedAttrForValues(updatedAttr);
      setAttributes(attributes.map((a) => (a.id === updatedAttr.id ? updatedAttr : a)));

      setNewValueText('');
      setNewValueSlug('');
      setFeedback({ type: 'success', message: `Đã thêm giá trị "${created.value}"!` });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi thêm giá trị',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteValue = async (attrId: number, val: AttributeValueResponse) => {
    if (!confirm(`Xóa giá trị "${val.value}"?`)) return;
    try {
      await deleteAdminAttributeValue(attrId, val.id);
      if (selectedAttrForValues && selectedAttrForValues.id === attrId) {
        const updatedValues = (selectedAttrForValues.values || []).filter((v) => v.id !== val.id);
        const updatedAttr = { ...selectedAttrForValues, values: updatedValues };
        setSelectedAttrForValues(updatedAttr);
        setAttributes(attributes.map((a) => (a.id === updatedAttr.id ? updatedAttr : a)));
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Không thể xóa giá trị');
    }
  };

  const filtered = attributes.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return a.name.toLowerCase().includes(q) || a.slug.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      {/* Search & Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <input
            type="text"
            placeholder="Tìm theo tên thuộc tính, slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />
        </div>

        <button
          type="button"
          onClick={openCreateAttrModal}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors"
        >
          + Thêm thuộc tính mới
        </button>
      </div>

      {/* Attributes Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Tên thuộc tính</th>
                <th className="px-4 py-3.5">Slug</th>
                <th className="px-4 py-3.5">Các giá trị (Values)</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Đang tải danh sách thuộc tính...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Không tìm thấy thuộc tính nào.
                  </td>
                </tr>
              ) : (
                filtered.map((attr) => (
                  <tr key={attr.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-slate-500">#{attr.id}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800">{attr.name}</div>
                      {attr.description && (
                        <div className="max-w-md truncate text-[11px] text-slate-500">
                          {attr.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-500">{attr.slug}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5 max-w-sm">
                        {attr.values && attr.values.length > 0 ? (
                          attr.values.map((v) => (
                            <span
                              key={v.id}
                              className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200"
                            >
                              {v.value}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Chưa có giá trị</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openValuesModal(attr)}
                        className="inline-flex items-center rounded bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 border border-blue-200"
                      >
                        Quản lý giá trị ({attr.values?.length || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditAttrModal(attr)}
                        className="inline-flex items-center rounded bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-900 hover:text-white"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttr(attr)}
                        className="inline-flex items-center rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Attribute Form */}
      {isAttrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingAttr ? 'Chỉnh sửa thuộc tính' : 'Thêm thuộc tính mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAttrModalOpen(false)}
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

            <form onSubmit={handleAttrFormSubmit} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700">Tên thuộc tính *</label>
                <input
                  type="text"
                  required
                  value={attrName}
                  onChange={(e) => {
                    setAttrName(e.target.value);
                    if (!editingAttr) {
                      setAttrSlug(
                        e.target.value
                          .toLowerCase()
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')
                          .replace(/[^a-z0-9]/g, '-')
                          .replace(/-+/g, '-')
                          .replace(/^-|-$/g, '')
                      );
                    }
                  }}
                  placeholder="Ví dụ: Màu sắc, Dung tích, Công suất..."
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Slug *</label>
                <input
                  type="text"
                  required
                  value={attrSlug}
                  onChange={(e) => setAttrSlug(e.target.value)}
                  placeholder="color, capacity, power..."
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Mô tả</label>
                <textarea
                  rows={3}
                  value={attrDesc}
                  onChange={(e) => setAttrDesc(e.target.value)}
                  placeholder="Mô tả thuộc tính..."
                  className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAttrModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {isSaving ? 'Đang lưu...' : editingAttr ? 'Cập nhật' : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Values Manager */}
      {isValueModalOpen && selectedAttrForValues && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Giá trị của thuộc tính: <span className="text-blue-600">{selectedAttrForValues.name}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsValueModalOpen(false)}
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

            {/* List of current values */}
            <div className="space-y-2">
              <label className="font-bold text-slate-700">Các giá trị hiện có ({selectedAttrForValues.values?.length || 0}):</label>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 rounded-lg border border-slate-100 bg-slate-50/50">
                {selectedAttrForValues.values && selectedAttrForValues.values.length > 0 ? (
                  selectedAttrForValues.values.map((val) => (
                    <span
                      key={val.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 border border-slate-200 shadow-sm"
                    >
                      <span>{val.value}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteValue(selectedAttrForValues.id, val)}
                        className="text-slate-400 hover:text-rose-600 font-bold ml-1"
                        aria-label={`Xóa giá trị ${val.value}`}
                      >
                        ✕
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400 italic p-1">Chưa có giá trị nào</span>
                )}
              </div>
            </div>

            {/* Form to add new value */}
            <form onSubmit={handleAddValue} className="border-t border-slate-100 pt-4 space-y-3">
              <h4 className="font-bold text-slate-800">Thêm giá trị mới</h4>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600">Giá trị (Label) *</label>
                  <input
                    type="text"
                    required
                    value={newValueText}
                    onChange={(e) => {
                      setNewValueText(e.target.value);
                      setNewValueSlug(
                        e.target.value
                          .toLowerCase()
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')
                          .replace(/[^a-z0-9]/g, '-')
                          .replace(/-+/g, '-')
                          .replace(/^-|-$/g, '')
                      );
                    }}
                    placeholder="Ví dụ: Đen, Trắng, 1.8L..."
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-600">Slug *</label>
                  <input
                    type="text"
                    required
                    value={newValueSlug}
                    onChange={(e) => setNewValueSlug(e.target.value)}
                    placeholder="black, white, 1-8l..."
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {isSaving ? 'Đang thêm...' : '+ Thêm giá trị'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
