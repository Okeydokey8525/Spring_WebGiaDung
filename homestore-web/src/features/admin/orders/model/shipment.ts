export const carriers = {
  GHN: 'Giao Hàng Nhanh (GHN)',
  GHTK: 'Giao Hàng Tiết Kiệm (GHTK)',
  VIETTEL_POST: 'Viettel Post',
  VNPOST: 'VNPost / EMS',
  JT: 'J&T Express',
  SPX: 'SPX Express',
  SELF: 'Shop tự giao',
  OTHER: 'Hãng khác',
} as const;

export type Carrier = keyof typeof carriers;

export type Shipment = {
  carrier: Carrier | null;
  carrierName: string | null;
  trackingCode: string | null;
  revision: number;
  batch: string | null;
};

export type ShipmentLine = {
  orderId: number;
  revision: number;
  carrier: Carrier;
  carrierName: string | null;
  trackingCode: string | null;
};

export function carrierLabel(shipment: Shipment) {
  if (!shipment.carrier) return 'Chưa chọn hãng giao';
  return shipment.carrier === 'OTHER' && shipment.carrierName
    ? shipment.carrierName
    : carriers[shipment.carrier];
}

export function shipmentLine(orderId: number, shipment: Shipment, requireCode: boolean): ShipmentLine {
  const { carrier, revision } = shipment;
  const trackingCode = shipment.trackingCode?.trim() || null;
  const carrierName = carrier === 'OTHER' ? shipment.carrierName?.trim() || null : null;
  if (!carrier) throw new Error('Chọn hãng giao.');
  if (carrier === 'OTHER' && !carrierName) throw new Error('Nhập tên hãng giao.');
  if (requireCode && carrier !== 'SELF' && !trackingCode) throw new Error('Nhập mã vận đơn.');
  if (trackingCode && !/^[A-Za-z0-9][A-Za-z0-9._/-]{0,63}$/.test(trackingCode)) {
    throw new Error('Mã vận đơn chỉ dùng chữ, số, dấu chấm, gạch hoặc dấu /.');
  }
  return { orderId, revision, carrier, carrierName, trackingCode };
}

export function packingHref(selection: number[] | string) {
  const params = new URLSearchParams();
  if (typeof selection === 'string') params.set('batch', selection);
  else params.set('ids', selection.join(','));
  return '/admin/orders/packing?' + params;
}
