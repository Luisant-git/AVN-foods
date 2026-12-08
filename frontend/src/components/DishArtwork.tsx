import React, { useEffect, useState } from 'react';
import { MasterItem } from '../types/erp';

const BACKEND_ORIGIN = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/api\/?$/, '');

function normalizeMediaUrl(url?: string): string | undefined {
  const trimmed = url?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/uploads/')) return `${BACKEND_ORIGIN}${trimmed}`;
  if (/^http:\/\/(localhost|127\.0\.0\.1):5000\/uploads\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\/(localhost|127\.0\.0\.1):5000/i, BACKEND_ORIGIN);
  }
  return trimmed;
}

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
  'SEMI-IDLI-01': '/dishes/extra-idli.jpg',
  'SEMI-SAMB-02': '/dishes/extra-sambar.jpg',
  'SEMI-CHTN-03': '/dishes/extra-chutney.jpg',
  'SEMI-PONG-04': '/dishes/pongal.jpg',
  'SEMI-MEAL-05': '/dishes/thali.jpg',
  'SEMI-BIRY-06': '/dishes/biryani.jpg',
  'SEMI-PANR-07': '/dishes/paneer.jpg',
  'SEMI-COFF-08': '/dishes/coffee.jpg',
  'SEMI-LIME-09': '/dishes/cooler.jpg',
  'SEMI-CHAP-10': '/dishes/chappathi.jpg',
  'FIN-CHAP-01': '/dishes/chappathi.jpg',
};

/** Returns the matching local dish/ingredient image URL for a food title, or null if none matches. */
export function findTitleMatchedArtworkSrc(title: string): string | null {
  const label = title.trim().toLowerCase();
  if (!label) return null;
  if (label.includes('chap') || label.includes('roti') || label.includes('phulka')) {
    return '/dishes/chappathi.jpg';
  }
  if (label.includes('decoction') || label.includes('coffee') || label.includes('tea') || label.includes('chai')) {
    return '/dishes/coffee.jpg';
  }
  if (label.includes('cooler') || label.includes('lemon') || label.includes('juice') || label.includes('buttermilk')) {
    return '/dishes/cooler.jpg';
  }
  if (label.includes('biryani')) return '/dishes/biryani.jpg';
  if (label.includes('pulao') || label.includes('paneer')) return '/dishes/paneer.jpg';
  if (label.includes('pongal')) return '/dishes/pongal.jpg';
  if (label.includes('idli') || label.includes('idly') || label.includes('tiffin')) return '/dishes/idli.jpg';
  if (label.includes('thali') || label.includes('meal')) return '/dishes/thali.jpg';
  if (label.includes('sambar') || label.includes('kurma') || label.includes('gravy') || label.includes('gravies')) {
    return '/dishes/extra-sambar.jpg';
  }
  if (label.includes('raita') || label.includes('chutney') || label.includes('sauce')) {
    return '/dishes/extra-chutney.jpg';
  }
  if (label.includes('batter')) return '/dishes/semi-batter.jpg';
  if (label.includes('vada')) return '/dishes/extra-vada.jpg';
  if (label.includes('dosa')) return '/dishes/extra-dosa.jpg';
  return null;
}

/** Picks the best studio food photo key from a menu dish or combo title. */
export function inferArtworkKeyFromTitle(
  title: string
): NonNullable<MasterItem['artworkKey']> {
  const t = title.toLowerCase();
  if (t.includes('pongal')) return 'pongal';
  if (t.includes('idli') || t.includes('idly') || t.includes('tiffin')) return 'idli';
  if (t.includes('biryani')) return 'biryani';
  if (t.includes('paneer') || t.includes('pulao')) return 'paneer';
  if (t.includes('coffee') || t.includes('tea') || t.includes('chai')) return 'coffee';
  if (t.includes('cooler') || t.includes('lemon') || t.includes('juice') || t.includes('buttermilk')) {
    return 'cooler';
  }
  if (t.includes('dosa')) return 'dosa';
  return 'thali';
}

export function resolveItemImageSrc(
  item?: Pick<MasterItem, 'id' | 'sku' | 'name' | 'category' | 'type' | 'artworkKey' | 'imageUrl'>,
  artworkKey?: MasterItem['artworkKey'],
  imageUrl?: string,
  ignoreUploadedUrl = false
): string {
  const directUrl = ignoreUploadedUrl ? undefined : normalizeMediaUrl(imageUrl || item?.imageUrl);
  if (directUrl) return directUrl;

  if (item?.sku && SKU_IMAGE_MAP[item.sku]) {
    return SKU_IMAGE_MAP[item.sku];
  }

  const label = `${item?.name ?? ''} ${item?.category ?? ''}`.toLowerCase();
  const titleMatch = findTitleMatchedArtworkSrc(item?.name ?? '');
  if (titleMatch) return titleMatch;
  if (label.trim()) {
    const labelMatch = findTitleMatchedArtworkSrc(label);
    if (labelMatch) return labelMatch;
    if (label.includes('rice')) return '/dishes/raw-rice.jpg';
    if (label.includes('urad') || label.includes('dal')) return '/dishes/raw-urad.jpg';
    if (label.includes('onion')) return '/dishes/raw-onion.jpg';
    if (label.includes('tomato')) return '/dishes/raw-tomato.jpg';
    if (label.includes('potato')) return '/dishes/raw-onion.jpg';
    if (label.includes('ghee') || label.includes('milk') || label.includes('dairy')) {
      return '/dishes/extra-ghee.jpg';
    }
    if (label.includes('box') || label.includes('pack') || label.includes('cover')) {
      return '/dishes/raw-pack.jpg';
    }
  }

  const key = artworkKey || item?.artworkKey;
  if (key) return `/dishes/${key}.jpg`;

  return item?.type === 'RAW_MATERIAL'
    ? '/dishes/raw-rice.jpg'
    : item?.type === 'SEMI_FINISHED'
      ? '/dishes/extra-sambar.jpg'
      : '/dishes/idli.jpg';
}

const DISH_LABELS: Record<NonNullable<MasterItem['artworkKey']>, string> = {
  dosa: 'Mini Sambar Idli Bowl',
  idli: 'Mini Sambar Idli Bowl',
  thali: 'Executive Pure Veg Meals Box',
  biryani: 'Veg Dum Biryani Bowl',
  paneer: 'Paneer Tikka Pulao Box',
  pongal: 'Ven Pongal Bowl',
  coffee: 'Kumbakonam Filter Coffee',
  cooler: 'Fresh Mint Lemon Cooler',
};

/** Renders uploaded item photo or studio product photograph across POS, Tablets & Stock Ledger. */
export const DishArtwork: React.FC<DishArtworkProps> = ({
  artworkKey = 'idli',
  imageUrl,
  item,
  className = 'h-24 w-24',
}) => {
  const primarySrc = resolveItemImageSrc(item, item ? item.artworkKey : artworkKey, imageUrl);
  const fallbackSrc = resolveItemImageSrc(item, item ? item.artworkKey : artworkKey, undefined, true);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [primarySrc]);

  const src = imgFailed ? fallbackSrc : primarySrc;
  const alt = item?.name ?? (artworkKey ? DISH_LABELS[artworkKey] : 'Menu item');

  return (
    <div className={`flex items-center justify-center overflow-hidden bg-white ${className}`}>
      <img
        src={src}
        alt=""
        aria-label={alt}
        loading="lazy"
        onError={() => {
          if (!imgFailed && src !== fallbackSrc) setImgFailed(true);
        }}
        className={`h-full w-full object-cover transition-transform duration-200 ${
          !src || src.startsWith('/dishes/')
            ? 'scale-[1.18] mix-blend-multiply group-hover:scale-[1.26]'
            : 'group-hover:scale-105'
        }`}
      />
    </div>
  );
};
