import React from 'react';
import { MasterItem } from '../types/erp';

interface DishArtworkProps {
  artworkKey?: MasterItem['artworkKey'];
  imageUrl?: string;
  item?: Pick<MasterItem, 'id' | 'sku' | 'name' | 'category' | 'type' | 'artworkKey' | 'imageUrl'>;
  className?: string;
}

const SKU_IMAGE_MAP: Record<string, string> = {
  'RAW-RICE-01': '/dishes/raw-rice.jpg',
  'RAW-URAD-02': '/dishes/raw-urad.jpg',
  'RAW-ONION-03': '/dishes/raw-onion.jpg',
  'RAW-TOM-04': '/dishes/raw-tomato.jpg',
  'RAW-GHEE-05': '/dishes/extra-ghee.jpg',
  'RAW-PACK-06': '/dishes/raw-pack.jpg',
  'SEMI-BATT-01': '/dishes/semi-batter.jpg',
  'SEMI-SAMB-02': '/dishes/extra-sambar.jpg',
  'SEMI-CHTN-03': '/dishes/extra-chutney.jpg',
};

export function resolveItemImageSrc(
  item?: Pick<MasterItem, 'id' | 'sku' | 'name' | 'category' | 'type' | 'artworkKey' | 'imageUrl'>,
  artworkKey?: MasterItem['artworkKey'],
  imageUrl?: string
): string {
  const directUrl = imageUrl || item?.imageUrl;
  if (directUrl) return directUrl;

  const key = artworkKey || item?.artworkKey;
  if (key) return `/dishes/${key}.jpg`;

  if (item?.sku && SKU_IMAGE_MAP[item.sku]) {
    return SKU_IMAGE_MAP[item.sku];
  }

  const label = `${item?.name ?? ''} ${item?.category ?? ''}`.toLowerCase();
  if (label.includes('rice')) return '/dishes/raw-rice.jpg';
  if (label.includes('urad') || label.includes('dal')) return '/dishes/raw-urad.jpg';
  if (label.includes('onion')) return '/dishes/raw-onion.jpg';
  if (label.includes('tomato')) return '/dishes/raw-tomato.jpg';
  if (label.includes('ghee') || label.includes('dairy')) return '/dishes/extra-ghee.jpg';
  if (label.includes('box') || label.includes('pack')) return '/dishes/raw-pack.jpg';
  if (label.includes('batter')) return '/dishes/semi-batter.jpg';
  if (label.includes('sambar') || label.includes('grav')) return '/dishes/extra-sambar.jpg';
  if (label.includes('chutney') || label.includes('sauce')) return '/dishes/extra-chutney.jpg';
  if (label.includes('coffee')) return '/dishes/coffee.jpg';
  if (label.includes('lemon') || label.includes('cooler')) return '/dishes/cooler.jpg';

  return item?.type === 'RAW_MATERIAL'
    ? '/dishes/raw-rice.jpg'
    : item?.type === 'SEMI_FINISHED'
      ? '/dishes/semi-batter.jpg'
      : '/dishes/dosa.jpg';
}

const DISH_LABELS: Record<NonNullable<MasterItem['artworkKey']>, string> = {
  dosa: 'Ghee Roast Masala Dosa',
  idli: 'Mini Idli & Medu Vada Combo',
  thali: 'Executive South Indian Thali',
  biryani: 'Chettinad Chicken Biryani Bowl',
  paneer: 'Paneer Tikka Pulao Box',
  pongal: 'Ven Pongal & Coconut Chutney',
  coffee: 'Kumbakonam Filter Coffee',
  cooler: 'Fresh Mint Lemon Cooler',
};

/** Renders uploaded item photo or studio product photograph across POS, Tablets & Stock Ledger. */
export const DishArtwork: React.FC<DishArtworkProps> = ({
  artworkKey = 'dosa',
  imageUrl,
  item,
  className = 'h-24 w-24',
}) => {
  const src = resolveItemImageSrc(item, item ? item.artworkKey : artworkKey, imageUrl);
  const alt = item?.name ?? (artworkKey ? DISH_LABELS[artworkKey] : 'Menu item');

  return (
    <div className={`flex items-center justify-center overflow-hidden bg-white ${className}`}>
      <img
        src={src}
        alt=""
        aria-label={alt}
        loading="lazy"
        className={`h-full w-full object-cover transition-transform duration-200 ${
          !src || src.startsWith('/dishes/')
            ? 'scale-[1.18] mix-blend-multiply group-hover:scale-[1.26]'
            : 'group-hover:scale-105'
        }`}
      />
    </div>
  );
};
