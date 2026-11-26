import { Heart, ShoppingCart, Star } from 'lucide-react';
import type { Language, Product } from '../types.ts';
import { COPY, calculateDiscountPercent, formatEgp } from '../lib/i18n.ts';
import { CATEGORIES } from '../data/seedCatalog.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
  lang: Language;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  lang,
  isWishlisted,
  onSelect,
  onToggleWishlist,
  onQuickAdd,
}: ProductCardProps) {
  const t = COPY[lang];
  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const cat = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = cat ? (lang === 'ar' ? cat.nameAr : cat.nameEn) : product.category;
  const discount = calculateDiscountPercent(product.priceEgp, product.previousPriceEgp);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-white border border-zinc-200 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md">
      <div className="relative">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="block w-full aspect-[4/3] text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-label={title}
        >
          <ProductVisual
            imageUrl={product.imageUrl}
            artworkKey={product.artworkKey}
            alt={title}
            brand={product.brand}
            className="w-full h-full"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={
            isWishlisted
              ? lang === 'ar'
                ? 'إزالة من المفضلة'
                : 'Remove from wishlist'
              : lang === 'ar'
                ? 'أضف إلى المفضلة'
                : 'Add to wishlist'
          }
          className={`absolute top-2.5 end-2.5 w-10 h-10 rounded-lg border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
            isWishlisted
              ? 'bg-zinc-900 border-zinc-900 text-amber-400'
              : 'bg-white/95 border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:border-zinc-300'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-4 gap-2">
        {/* Clean unboxed metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <div className="truncate">
            <span className="font-medium text-zinc-700">{product.brand}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{catLabel}</span>
          </div>
          {discount && (
            <span className="font-mono text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
              -{discount}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-start text-sm sm:text-[15px] font-semibold text-zinc-900 leading-snug line-clamp-2 min-h-[2.6rem] hover:text-amber-700 transition-colors focus-visible:outline-none focus-visible:underline"
        >
          {title}
        </button>

        <div className="flex items-center gap-1.5 text-xs text-zinc-500 tabular-nums">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
          <span className="font-medium text-zinc-800">{product.rating.toFixed(1)}</span>
          <span>({product.reviewCount})</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              outOfStock
                ? 'text-red-600 font-medium'
                : product.stock <= 5
                  ? 'text-amber-700 font-medium'
                  : 'text-emerald-700 font-medium'
            }
          >
            {outOfStock ? t.outOfStock : product.stock <= 5 ? t.lowStock : t.inStock}
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-zinc-100 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-base font-bold text-zinc-900 tabular-nums">
              {formatEgp(product.priceEgp, lang)}
            </div>
            {product.previousPriceEgp && product.previousPriceEgp > product.priceEgp && (
              <div className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                {formatEgp(product.previousPriceEgp, lang)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-40 disabled:cursor-not-allowed bg-amber-500 text-zinc-950 hover:bg-amber-400"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{t.addToCart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
