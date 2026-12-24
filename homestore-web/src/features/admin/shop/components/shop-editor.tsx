'use client';

import React, { useState } from 'react';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { fetchShopSettings, type ShopSettings } from '../data/shop-api';
import { OrderingSwitch } from './ordering-switch';
import { ShopForm } from './shop-form';

export function ShopEditor() {
  return (
    <LoadGate load={fetchShopSettings}>
      {(shop) => <LoadedShop initial={shop} />}
    </LoadGate>
  );
}

function LoadedShop({ initial }: { initial: ShopSettings }) {
  const [shop, setShop] = useState(initial);

  return (
    <div className="grid max-w-2xl gap-8">
      <OrderingSwitch shop={shop} onChange={setShop} />
      <ShopForm shop={shop} onSaved={setShop} />
    </div>
  );
}
