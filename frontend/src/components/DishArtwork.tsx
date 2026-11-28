import React from 'react';
import { MasterItem } from '../types/erp';

interface DishArtworkProps {
  artworkKey?: MasterItem['artworkKey'];
  imageUrl?: string;
  className?: string;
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

/** Renders uploaded item photo or studio dish photograph for menu cards across POS & Tablets. */
export const DishArtwork: React.FC<DishArtworkProps> = ({
  artworkKey = 'dosa',
  imageUrl,
  className = 'h-24 w-24',
}) => {
  const src = imageUrl || `/dishes/${artworkKey}.jpg`;
  const alt = DISH_LABELS[artworkKey] ?? 'Menu item';

  return (
    <div className={`flex items-center justify-center overflow-hidden bg-white ${className}`}>
      <img
        src={src}
        alt=""
        aria-label={alt}
        loading="lazy"
        className={`h-full w-full object-cover transition-transform duration-200 ${
          !imageUrl || imageUrl.startsWith('/dishes/')
            ? 'scale-[1.18] mix-blend-multiply group-hover:scale-[1.26]'
            : 'group-hover:scale-105'
        }`}
      />
    </div>
  );
};
