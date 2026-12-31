import { inputBox } from '@/features/admin/goods/components/styles';
import { carriers, type Carrier, type Shipment } from '../model/shipment';

export function CarrierPicker({
  value, onChange, label = 'Hãng giao',
}: {
  value: Carrier | null;
  onChange: (carrier: Carrier | null) => void;
  label?: string;
}) {
  return <label className="grid gap-1 font-medium">
    {label}
    <select className={inputBox} value={value ?? ''} onChange={(event) => onChange(event.target.value as Carrier || null)}>
      <option value="">Chọn hãng giao</option>
      {Object.entries(carriers).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
    </select>
  </label>;
}

export function ShipmentFields({ value, onChange }: { value: Shipment; onChange: (shipment: Shipment) => void }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <CarrierPicker value={value.carrier} onChange={(carrier) =>
      onChange({ ...value, carrier, carrierName: carrier === 'OTHER' ? value.carrierName : null,
        trackingCode: value.carrier === carrier ? value.trackingCode : null })} />
    {value.carrier === 'OTHER' && <label className="grid gap-1 font-medium">
      Tên hãng giao
      <input className={inputBox} value={value.carrierName ?? ''} maxLength={80}
        onChange={(event) => onChange({ ...value, carrierName: event.target.value })} />
    </label>}
    <label className="grid gap-1 font-medium">
      Mã vận đơn{value.carrier === 'SELF' ? ' (nếu có)' : ''}
      <input className={inputBox} value={value.trackingCode ?? ''} maxLength={64} autoComplete="off"
        spellCheck={false} onChange={(event) => onChange({ ...value, trackingCode: event.target.value })} />
    </label>
  </div>;
}
