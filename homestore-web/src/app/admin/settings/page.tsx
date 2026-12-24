import { redirect } from 'next/navigation';

/** Trang cài đặt cũ chỉ lưu trên máy đang mở, khách không thấy. Ai còn giữ địa chỉ này thì sang trang thật. */
export default function AdminSettingsPage() {
  redirect('/admin/shop');
}
