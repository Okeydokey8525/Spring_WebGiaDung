'use client';

import React, { useState } from 'react';
import type { PublicProductDetail, PublicProductVariant } from '@/features/catalog/model/public-product';
import { ProductMediaPanel } from './product-media-panel';
import { ProductDetailSummary } from './product-detail-summary';

interface ProductDetailClientProps {
  product: PublicProductDetail;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const variants = product.variants || [];
  const mediaList = product.media || [];

  const [selectedVariant, setSelectedVariant] = useState<PublicProductVariant | null>(
    variants.length > 0 ? variants[0] : null
  );

  const [activeMediaIndex, setActiveMediaIndex] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);

  const handleSelectVariant = (variant: PublicProductVariant) => {
    setSelectedVariant(variant);

    // If this variant has a dedicated image in the media gallery, switch to it
    const variantMediaIndex = mediaList.findIndex((m) => m.variantId === variant.id);
    if (variantMediaIndex !== -1) {
      setActiveMediaIndex(variantMediaIndex);
    }
  };

  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
      <ProductMediaPanel
        item={product}
        mediaList={mediaList}
        activeMediaIndex={activeMediaIndex}
        onSelectMediaIndex={setActiveMediaIndex}
      />
      <ProductDetailSummary
        item={product}
        selectedVariant={selectedVariant}
        onSelectVariant={handleSelectVariant}
        quantity={quantity}
        onQuantityChange={setQuantity}
      />
    </div>
  );
}
