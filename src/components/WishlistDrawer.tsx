import { useEffect } from 'react';
import { Heart, ShoppingCart, Trash2, X } from 'lucide-react';
import type { Language, Product } from '../types.ts';
import { COPY, formatEgp } from '../lib/i18n.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface WishlistDrawerProps {
  open: boolean;
  lang: Language;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function WishlistDrawer({
  open,
  lang,
  products,
  onClose,
  onRemove,
  onAddToCart,
  onSelectProduct,
}: WishlistDrawerProps) {
  const t = COPY[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.wishlist}
    >
      <div className="flex-1" onClick={onClose} />
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-s border-zinc-200">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-bold text-zinc-900">
              {t.wishlist} ({products.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {products.length === 0 ? (
            <div className="py-16 text-center">
              <Heart className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-zinc-900">{t.emptyWishlist}</h3>
              <p className="text-sm text-zinc-500 mt-1">{t.emptyWishlistDesc}</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {products.map((p) => {
                const title = lang === 'ar' ? p.nameAr : p.nameEn;
                return (
                  <div key={p.id} className="py-4 flex gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProduct(p);
                        onClose();
                      }}
                      className="w-20 h-16 rounded-lg overflow-hidden border border-zinc-200 shrink-0"
                    >
                      <ProductVisual
                        imageUrl={p.imageUrl}
                        artworkKey={p.artworkKey}
                        alt={title}
                        className="w-full h-full"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProduct(p);
                          onClose();
                        }}
                        className="text-start text-sm font-semibold text-zinc-900 line-clamp-2 hover:text-amber-700"
                      >
                        {title}
                      </button>
                      <div className="font-mono text-sm font-bold text-zinc-900 mt-1 tabular-nums">
                        {formatEgp(p.priceEgp, lang)}
                      </div>
                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          type="button"
                          disabled={p.stock <= 0}
                          onClick={() => onAddToCart(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold disabled:opacity-40"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>{t.addToCart}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(p.id)}
                          aria-label="Remove from wishlist"
                          className="p-1.5 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
