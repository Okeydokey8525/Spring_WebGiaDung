'use client';

import { useEffect, useRef, useState } from 'react';
import type { Picture } from '@/features/admin/banners/model/banner-draft';
import { uploadPhoto } from '@/features/admin/goods/data/goods-api';
import { preparePhoto } from '@/features/admin/goods/data/prepare-photo';
import { writeBody } from '@/features/articles/model/article';
import type { DraftPart } from './model/body-draft';

/** Mở ảnh từ máy để xem trước, rồi gửi lên khi bấm lưu. Dùng cho bài viết và phần kể thêm của món. */
export function useBodyPictures() {
  const opened = useRef<string[]>([]);
  // Mạng rớt giữa chừng rồi bấm lại: ảnh đã lên thì không gửi lần nữa.
  const [sent] = useState(() => new WeakMap<Picture, string>());

  useEffect(() => {
    const previews = opened.current;
    return () => previews.forEach((src) => URL.revokeObjectURL(src));
  }, []);

  const openPicture = (file: File): Picture => {
    const src = URL.createObjectURL(file);
    opened.current.push(src);
    return { src, file, position: 50 };
  };

  /** Không có `ratio` thì giữ nguyên khung ảnh. */
  const send = async (picture: Picture, ratio?: number): Promise<string> => {
    const url = picture.url ?? sent.get(picture);
    if (url) return url;
    const uploaded = await uploadPhoto(
      await preparePhoto(
        picture.file as File,
        ratio ? { ratio, position: picture.position } : undefined
      )
    );
    sent.set(picture, uploaded);
    return uploaded;
  };

  const sendBody = async (parts: DraftPart[]): Promise<string> => {
    const sentParts = [];
    // Gửi lần lượt: mạng 4G yếu mà gửi cùng lúc nhiều ảnh thì dễ rớt cả loạt.
    for (const part of parts)
      sentParts.push(
        'text' in part
          ? { text: part.text }
          : { url: await send(part.picture), caption: part.caption }
      );
    return writeBody(sentParts);
  };

  return { openPicture, send, sendBody };
}
