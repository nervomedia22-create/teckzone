import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import type { Language, Product } from '../types.ts';
import { CATEGORIES, EGYPT_GOVERNORATES } from '../data/seedCatalog.ts';
import { COPY, calculateDiscountPercent, formatEgp } from '../lib/i18n.ts';
import { ProductVisual } from './ProductVisual.tsx';
import { ProductCard } from './ProductCard.tsx';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  lang: Language;
  selectedGovernorate: string;
  wishlistIds: string[];
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number, variants: Record<string, string>) => void;
}

export function ProductDetailView({
  product,
  relatedProducts,
  lang,
  selectedGovernorate,
  wishlistIds,
  onBack,
  onSelectProduct,
  onToggleWishlist,
  onAddToCart,
}: ProductDetailViewProps) {
  const t = COPY[lang];
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setQuantity(1);
    const defaults: Record<string, string> = {};
    for (const v of product.variants) {
      if (v.options.length > 0) {
        defaults[v.nameEn] = v.options[0];
      }
    }
    setSelectedVariants(defaults);
  }, [product]);

  const title = lang === 'ar' ? product.nameAr : product.nameEn;
  const desc = lang === 'ar' ? product.descriptionAr : product.descriptionEn;
  const warranty = lang === 'ar' ? product.warrantyAr : product.warrantyEn;
  const cat = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = cat ? (lang === 'ar' ? cat.nameAr : cat.nameEn) : product.category;
  const gov =
    EGYPT_GOVERNORATES.find((g) => g.id === selectedGovernorate) || EGYPT_GOVERNORATES[0];
  const discount = calculateDiscountPercent(product.priceEgp, product.previousPriceEgp);
  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedVariants);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors whitespace-nowrap"
        >
          {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{t.backToStore}</span>
        </button>

        <nav aria-label="Breadcrumb" className="text-xs text-zinc-500 flex items-center gap-2">
          <span>TECHZONE</span>
          <span aria-hidden="true">/</span>
          <span>{catLabel}</span>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-900 font-medium truncate max-w-[200px] sm:max-w-xs">{title}</span>
        </nav>
      </div>

      {/* Main Split Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Showcase */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <div className="aspect-[4/3] w-full">
            <ProductVisual
              imageUrl={product.imageUrl}
              artworkKey={product.artworkKey}
              alt={title}
              brand={product.brand}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2">
              <span className="font-semibold text-zinc-800">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{catLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{product.sku}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 leading-tight [text-wrap:balance]">
              {title}
            </h1>

            <div className="flex items-center gap-2 mt-3 text-sm text-zinc-600 tabular-nums">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span className="font-semibold text-zinc-900">{product.rating.toFixed(1)}</span>
              <span>
                ({product.reviewCount} {lang === 'ar' ? 'تقييم' : 'reviews'})
              </span>
              <span aria-hidden="true">·</span>
              <span className={outOfStock ? 'text-red-600 font-medium' : 'text-emerald-700 font-medium'}>
                {outOfStock
                  ? t.outOfStock
                  : lang === 'ar'
                    ? `متوفر (${product.stock} قطعة)`
                    : `${t.inStock} (${product.stock} units)`}
              </span>
            </div>
          </div>

          {/* EGP Price Block */}
          <div className="py-4 border-y border-zinc-100">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-mono text-3xl font-bold text-zinc-900 tabular-nums">
                {formatEgp(product.priceEgp, lang)}
              </span>
              {product.previousPriceEgp && product.previousPriceEgp > product.priceEgp && (
                <span className="font-mono text-base text-zinc-400 line-through tabular-nums">
                  {formatEgp(product.previousPriceEgp, lang)}
                </span>
              )}
              {discount && (
                <span className="font-mono text-sm font-semibold text-amber-700">
                  {t.savePercent(discount)}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {lang === 'ar' ? 'شامل ضريبة القيمة المضافة في مصر' : 'VAT included · Egypt local invoice'}
            </p>
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">{desc}</p>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-4">
              {product.variants.map((variant) => (
                <div key={variant.nameEn}>
                  <div className="text-xs font-semibold text-zinc-700 mb-2">
                    {lang === 'ar' ? variant.nameAr : variant.nameEn}:{' '}
                    <span className="text-zinc-900">{selectedVariants[variant.nameEn]}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {variant.options.map((opt) => {
                      const active = selectedVariants[variant.nameEn] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setSelectedVariants((prev) => ({ ...prev, [variant.nameEn]: opt }))
                          }
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex items-center gap-3 pt-1">
            <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-zinc-50">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-11 flex items-center justify-center text-zinc-700 hover:text-zinc-950 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= Math.max(1, product.stock)}
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="w-10 h-11 flex items-center justify-center text-zinc-700 hover:text-zinc-950 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {addedFeedback ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
              <span>
                {addedFeedback
                  ? lang === 'ar'
                    ? 'تمت الإضافة للسلة'
                    : 'Added to Cart'
                  : t.addToCart}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={t.wishlist}
              className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                isWishlisted
                  ? 'bg-zinc-900 border-zinc-900 text-amber-400'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-400'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Delivery & Warranty clarity */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 text-xs text-zinc-600">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-900">
                  {lang === 'ar'
                    ? `التوصيل إلى ${gov.nameAr} خلال ${gov.etaDays} أيام عمل`
                    : `Delivery to ${gov.nameEn} in ${gov.etaDays} business days`}
                </div>
                <div className="text-zinc-500">
                  {product.priceEgp * quantity >= 5000
                    ? lang === 'ar'
                      ? 'مؤهل للشحن السريع المجاني'
                      : 'Qualifies for Free Express Delivery'
                    : lang === 'ar'
                      ? `رسوم الشحن: ${formatEgp(gov.shippingFeeEgp, lang)}`
                      : `Shipping fee: ${formatEgp(gov.shippingFeeEgp, lang)}`}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-900">{warranty}</div>
                <div className="text-zinc-500">{t.returnPolicy}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications */}
      {Object.keys(product.specifications).length > 0 && (
        <section className="mt-10 bg-white border border-zinc-200 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">{t.specifications}</h2>
          <div className="divide-y divide-zinc-100">
            {Object.entries(product.specifications).map(([key, value]) => (
              <div
                key={key}
                className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm"
              >
                <div className="font-medium text-zinc-500">{key}</div>
                <div className="sm:col-span-2 text-zinc-900 font-medium">{value}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-zinc-900 mb-5">{t.relatedProducts}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                lang={lang}
                isWishlisted={wishlistIds.includes(rel.id)}
                onSelect={onSelectProduct}
                onToggleWishlist={onToggleWishlist}
                onQuickAdd={(p) => onAddToCart(p, 1, {})}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
