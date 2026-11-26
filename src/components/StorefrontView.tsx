import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  Headphones,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import type { CategoryId, Language, Product, UserProfile } from '../types.ts';
import { CATEGORIES, EGYPT_GOVERNORATES } from '../data/seedCatalog.ts';
import { COPY, formatEgp } from '../lib/i18n.ts';
import { HeroEditorialVisual } from './ProductVisual.tsx';
import { ProductCard } from './ProductCard.tsx';

interface StorefrontViewProps {
  products: Product[];
  loading: boolean;
  lang: Language;
  user: UserProfile | null;
  selectedGovernorate: string;
  wishlistIds: string[];
  cartCount: number;
  onLanguageChange: (lang: Language) => void;
  onGovernorateChange: (gov: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export function StorefrontView({
  products,
  loading,
  lang,
  user,
  selectedGovernorate,
  wishlistIds,
  cartCount,
  onLanguageChange,
  onGovernorateChange,
  onSelectProduct,
  onToggleWishlist,
  onQuickAdd,
  onOpenCart,
  onOpenWishlist,
  onOpenAuth,
  onOpenAccount,
  onOpenAdmin,
}: StorefrontViewProps) {
  const t = COPY[lang];

  const [promoVisible, setPromoVisible] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all' | 'deals'>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(150000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [browsingCatalog, setBrowsingCatalog] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) set.add(p.brand);
    return Array.from(set).sort();
  }, [products]);

  const maxCatalogPrice = useMemo(() => {
    if (products.length === 0) return 150000;
    return Math.max(150000, ...products.map((p) => p.priceEgp));
  }, [products]);

  const hasActiveFilters =
    activeCategory !== 'all' ||
    selectedBrand !== 'all' ||
    searchQuery.trim() !== '' ||
    inStockOnly ||
    minRating > 0 ||
    maxPrice < maxCatalogPrice;

  const showCatalogGrid = browsingCatalog || hasActiveFilters;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory === 'deals' && !p.isDeal) return false;
      if (activeCategory !== 'all' && activeCategory !== 'deals' && p.category !== activeCategory) {
        return false;
      }
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (p.rating < minRating) return false;
      if (p.priceEgp > maxPrice) return false;
      if (q) {
        const hay = `${p.nameEn} ${p.nameAr} ${p.brand} ${p.category} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.priceEgp - b.priceEgp);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.priceEgp - a.priceEgp);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    return sorted;
  }, [products, activeCategory, selectedBrand, inStockOnly, minRating, maxPrice, searchQuery, sortBy]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.nameEn.toLowerCase().includes(q) ||
          p.nameAr.includes(q) ||
          p.brand.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.featured);
    return (feat.length >= 4 ? feat : products).slice(0, 8);
  }, [products]);

  const dealProducts = useMemo(
    () =>
      products
        .filter((p) => p.isDeal || (p.previousPriceEgp && p.previousPriceEgp > p.priceEgp))
        .slice(0, 4),
    [products],
  );

  const resetAllFilters = () => {
    setActiveCategory('all');
    setSelectedBrand('all');
    setSearchQuery('');
    setInStockOnly(false);
    setMinRating(0);
    setMaxPrice(maxCatalogPrice);
    setSortBy('featured');
  };

  const renderFilterControls = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-bold text-zinc-900 mb-2.5">{t.category}</h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              activeCategory === 'all'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            {t.allProducts}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('deals')}
            className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              activeCategory === 'deals'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            {t.deals}
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCategory(c.id)}
              className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeCategory === c.id
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {lang === 'ar' ? c.nameAr : c.nameEn}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-200">
        <div className="flex items-center justify-between text-xs font-bold text-zinc-900 mb-2">
          <span>{t.priceRange}</span>
          <span className="font-mono text-amber-700 tabular-nums">
            {formatEgp(maxPrice, lang)}
          </span>
        </div>
        <input
          type="range"
          min={5000}
          max={maxCatalogPrice}
          step={1000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-amber-500"
        />
      </div>

      <div className="pt-4 border-t border-zinc-200">
        <h3 className="text-xs font-bold text-zinc-900 mb-2.5">{t.brand}</h3>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedBrand('all')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedBrand === 'all'
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
            }`}
          >
            {lang === 'ar' ? 'الكل' : 'All'}
          </button>
          {brands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setSelectedBrand(b)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedBrand === b
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-200 space-y-3">
        <label className="flex items-center gap-2.5 text-xs font-medium text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded accent-amber-500"
          />
          <span>{t.inStockOnly}</span>
        </label>

        <div>
          <label className="block text-xs font-bold text-zinc-900 mb-1.5">{t.minRating}</label>
          <select
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-xs"
          >
            <option value={0}>{lang === 'ar' ? 'أي تقييم' : 'Any rating'}</option>
            <option value={4.5}>4.5+</option>
            <option value={4.8}>4.8+</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full min-h-[38px] rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
        >
          {t.clearFilters}
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-900">
      {/* Slim Dismissible Promo Strip (<= 38px) */}
      {promoVisible && (
        <div className="bg-zinc-950 text-zinc-100 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[36px] py-1.5 flex items-center justify-between gap-3">
            <span className="truncate">{t.promoStrip}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onLanguageChange(lang === 'en' ? 'ar' : 'en')}
                className="font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap"
              >
                {lang === 'en' ? 'العربية' : 'English'}
              </button>
              <button
                type="button"
                onClick={() => setPromoVisible(false)}
                aria-label="Dismiss banner"
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Responsive Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Brand Wordmark */}
            <button
              type="button"
              onClick={() => {
                resetAllFilters();
                setBrowsingCatalog(false);
              }}
              className="text-xl font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
            >
              TECH<span className="text-amber-500">ZONE</span>
            </button>

            {/* Governorate Selector (Desktop) */}
            <div className="hidden xl:flex items-center gap-1.5 text-xs text-zinc-600 shrink-0">
              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
              <select
                aria-label={t.deliverTo}
                value={selectedGovernorate}
                onChange={(e) => onGovernorateChange(e.target.value)}
                className="bg-transparent font-semibold text-zinc-900 focus:outline-none cursor-pointer"
              >
                {EGYPT_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {lang === 'ar' ? g.nameAr : g.nameEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Prominent Desktop Search Bar */}
            <div className="hidden md:block flex-1 max-w-xl relative">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setBrowsingCatalog(true);
                      setSearchFocused(false);
                    }
                  }}
                  placeholder={t.searchPlaceholder}
                  className="w-full h-11 ps-10 pe-9 rounded-xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Autocomplete Suggestions */}
              {searchFocused && searchSuggestions.length > 0 && (
                <div className="absolute top-full mt-1.5 inset-x-0 bg-white border border-zinc-200 rounded-xl shadow-lg overflow-hidden z-50">
                  {searchSuggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => onSelectProduct(p)}
                      className="w-full px-4 py-2.5 text-start hover:bg-zinc-50 flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="truncate font-medium text-zinc-900">
                        {lang === 'ar' ? p.nameAr : p.nameEn}
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-600 whitespace-nowrap tabular-nums">
                        {formatEgp(p.priceEgp, lang)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {!promoVisible && (
                <button
                  type="button"
                  onClick={() => onLanguageChange(lang === 'en' ? 'ar' : 'en')}
                  className="min-h-[40px] px-2.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
                >
                  {lang === 'en' ? 'عربي' : 'EN'}
                </button>
              )}

              {user ? (
                <button
                  type="button"
                  onClick={user.role === 'admin' ? onOpenAdmin : onOpenAccount}
                  className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-xs font-semibold text-zinc-900 whitespace-nowrap"
                >
                  <User className="w-4 h-4 text-amber-600" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {user.role === 'admin' ? t.adminPanel : user.fullName.split(' ')[0]}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-xs font-semibold text-zinc-900 whitespace-nowrap"
                >
                  <User className="w-4 h-4" />
                  <span>{t.signIn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenWishlist}
                aria-label={t.wishlist}
                className="relative w-10 h-10 rounded-lg border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center text-zinc-700"
              >
                <Heart className="w-4 h-4" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-900 text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                aria-label={t.cart}
                className="relative inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs whitespace-nowrap transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">{t.cart}</span>
                <span className="font-mono text-xs font-bold tabular-nums">{cartCount}</span>
              </button>
            </div>
          </div>

          {/* Mobile Full-Width Search Row */}
          <div className="mt-2.5 md:hidden relative">
            <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setBrowsingCatalog(true);
              }}
              placeholder={t.searchPlaceholder}
              className="w-full h-11 ps-10 pe-4 rounded-xl border border-zinc-200 bg-zinc-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Category Navigation Row */}
        <nav
          aria-label="Electronics categories"
          className="border-t border-zinc-100 bg-white overflow-x-auto"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 py-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setBrowsingCatalog(true);
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                showCatalogGrid && activeCategory === 'all'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
              }`}
            >
              {t.allProducts}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveCategory('deals');
                setBrowsingCatalog(true);
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeCategory === 'deals'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              {t.deals}
            </button>

            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setBrowsingCatalog(true);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-zinc-900 text-white font-semibold'
                    : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                }`}
              >
                {lang === 'ar' ? cat.nameAr : cat.nameEn}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {!showCatalogGrid ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14">
            {/* 1. Focused Editorial Hero Campaign */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                <div className="text-xs font-semibold text-amber-700">{t.heroKicker}</div>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-zinc-950 leading-[1.12] tracking-tight [text-wrap:balance]">
                  {t.heroTitle}
                </h1>
                <p className="text-base text-zinc-600 leading-relaxed max-w-xl">
                  {t.heroSubtitle}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setBrowsingCatalog(true);
                    }}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <span>{t.shopNow}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('deals');
                      setBrowsingCatalog(true);
                    }}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    {t.viewDeals}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroEditorialVisual />
              </div>
            </section>

            {/* 2. Quick Category Tiles */}
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">{t.quickCategories}</h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setBrowsingCatalog(true);
                  }}
                  className="text-xs font-semibold text-zinc-600 hover:text-zinc-950 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>{t.allProducts}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {CATEGORIES.map((cat) => {
                  const count = products.filter((p) => p.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setBrowsingCatalog(true);
                      }}
                      className="p-4 rounded-xl bg-white border border-zinc-200 hover:border-zinc-400 text-start transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="text-sm font-bold text-zinc-900">
                          {lang === 'ar' ? cat.nameAr : cat.nameEn}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
                          {lang === 'ar' ? cat.subtitleAr : cat.subtitleEn}
                        </div>
                      </div>
                      <div className="font-mono text-[11px] font-medium text-amber-700 tabular-nums">
                        {count} {lang === 'ar' ? 'جهاز' : 'items'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. Featured Electronics Collection */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">{t.featuredTitle}</h2>
                  <p className="text-sm text-zinc-500 mt-1">{t.featuredSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setBrowsingCatalog(true);
                  }}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800 whitespace-nowrap"
                >
                  {lang === 'ar' ? 'عرض الكل ←' : 'View full catalog →'}
                </button>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-80 rounded-xl bg-zinc-200/70 animate-pulse border border-zinc-200"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {featuredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      lang={lang}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onSelect={onSelectProduct}
                      onToggleWishlist={onToggleWishlist}
                      onQuickAdd={onQuickAdd}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* 4. Active Price Drops & Top Brands */}
            {dealProducts.length > 0 && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">{t.dealsTitle}</h2>
                    <p className="text-sm text-zinc-500 mt-1">{t.dealsSubtitle}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {dealProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      lang={lang}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onSelect={onSelectProduct}
                      onToggleWishlist={onToggleWishlist}
                      onQuickAdd={onQuickAdd}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Top Brands Strip */}
            <section className="py-6 border-y border-zinc-200 space-y-4">
              <h2 className="text-sm font-bold text-zinc-900">{t.brandsTitle}</h2>
              <div className="flex flex-wrap gap-2.5">
                {brands.map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => {
                      setSelectedBrand(brand);
                      setBrowsingCatalog(true);
                    }}
                    className="min-h-[42px] px-5 rounded-xl bg-white border border-zinc-200 hover:border-zinc-900 text-sm font-bold text-zinc-800 hover:text-zinc-950 transition-colors"
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </section>

            {/* 5. Service & Trust Highlights */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 rounded-xl bg-white border border-zinc-200 space-y-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-zinc-900">{t.trustWarrantyTitle}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{t.trustWarrantyDesc}</p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-zinc-200 space-y-2">
                <Truck className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-zinc-900">{t.trustDeliveryTitle}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{t.trustDeliveryDesc}</p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-zinc-200 space-y-2">
                <Wallet className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-zinc-900">{t.trustPaymentTitle}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{t.trustPaymentDesc}</p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-zinc-200 space-y-2">
                <Headphones className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-zinc-900">{t.trustSupportTitle}</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">{t.trustSupportDesc}</p>
              </div>
            </section>
          </div>
        ) : (
          /* CATALOG & MULTI-FACET FILTER VIEW */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200 mb-6">
              <div>
                <div className="text-xs text-zinc-500 flex items-center gap-2 mb-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllFilters();
                      setBrowsingCatalog(false);
                    }}
                    className="hover:text-zinc-900"
                  >
                    TECHZONE
                  </button>
                  <span>/</span>
                  <span className="text-zinc-900 font-medium">
                    {activeCategory === 'all'
                      ? t.allProducts
                      : activeCategory === 'deals'
                        ? t.deals
                        : CATEGORIES.find((c) => c.id === activeCategory)?.[
                            lang === 'ar' ? 'nameAr' : 'nameEn'
                          ]}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-zinc-950">
                  {searchQuery
                    ? lang === 'ar'
                      ? `نتائج البحث: "${searchQuery}"`
                      : `Search: "${searchQuery}"`
                    : activeCategory === 'all'
                      ? t.allProducts
                      : activeCategory === 'deals'
                        ? t.deals
                        : CATEGORIES.find((c) => c.id === activeCategory)?.[
                            lang === 'ar' ? 'nameAr' : 'nameEn'
                          ]}
                </h1>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  {t.showingResults(filteredProducts.length)}
                </span>

                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-800"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{t.filters}</span>
                </button>

                <select
                  aria-label={t.sortBy}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="h-10 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="featured">{t.sortFeatured}</option>
                  <option value="price-asc">{t.sortPriceAsc}</option>
                  <option value="price-desc">{t.sortPriceDesc}</option>
                  <option value="rating">{t.sortRating}</option>
                </select>
              </div>
            </div>

            {/* Active Removable Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {activeCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium"
                  >
                    <span>{activeCategory}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedBrand !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedBrand('all')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium"
                  >
                    <span>{selectedBrand}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {inStockOnly && (
                  <button
                    type="button"
                    onClick={() => setInStockOnly(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium"
                  >
                    <span>{t.inStockOnly}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-amber-700 hover:underline px-2"
                >
                  {t.clearFilters}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Desktop Sidebar Filters */}
              <aside className="hidden lg:block lg:col-span-3 bg-white border border-zinc-200 rounded-2xl p-5 sticky top-36">
                {renderFilterControls()}
              </aside>

              {/* Product Grid */}
              <div className="lg:col-span-9">
                {filteredProducts.length === 0 ? (
                  <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
                    <Sparkles className="w-8 h-8 text-zinc-300 mx-auto" />
                    <h2 className="text-base font-bold text-zinc-900">{t.noProductsTitle}</h2>
                    <p className="text-sm text-zinc-500">{t.noProductsDesc}</p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="min-h-[42px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
                    >
                      {t.clearFilters}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        lang={lang}
                        isWishlisted={wishlistIds.includes(product.id)}
                        onSelect={onSelectProduct}
                        onToggleWishlist={onToggleWishlist}
                        onQuickAdd={onQuickAdd}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex-1" onClick={() => setMobileFiltersOpen(false)} />
          <div className="w-full max-w-xs bg-white h-full flex flex-col p-5 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-200">
              <h2 className="text-sm font-bold text-zinc-900">{t.filters}</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderFilterControls()}
          </div>
        </div>
      )}

      {/* Clean Marketplace Footer */}
      <footer className="bg-zinc-950 text-zinc-300 mt-16 border-t border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <div className="text-lg font-bold text-white">
              TECH<span className="text-amber-400">ZONE</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">{t.demoDataNote}</p>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-white">{t.category}</div>
            <div className="flex flex-col items-start gap-1.5 text-xs text-zinc-400">
              {CATEGORIES.slice(0, 5).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(c.id);
                    setBrowsingCatalog(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-amber-400 transition-colors"
                >
                  {lang === 'ar' ? c.nameAr : c.nameEn}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-white">
              {lang === 'ar' ? 'الحساب والدعم' : 'Account & Support'}
            </div>
            <div className="flex flex-col items-start gap-1.5 text-xs text-zinc-400">
              <button
                type="button"
                onClick={user ? (user.role === 'admin' ? onOpenAdmin : onOpenAccount) : onOpenAuth}
                className="hover:text-amber-400 transition-colors"
              >
                {lang === 'ar' ? 'تتبع طلباتك' : 'Order History & Live Tracking'}
              </button>
              <button
                type="button"
                onClick={onOpenWishlist}
                className="hover:text-amber-400 transition-colors"
              >
                {t.wishlist}
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="hover:text-amber-400 transition-colors"
              >
                {lang === 'ar' ? 'تسجيل الدخول / حساب المدير' : 'Customer & Admin Sign In'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-white">
              {lang === 'ar' ? 'الدفع والتوصيل في مصر' : 'Egypt Delivery & Payments'}
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {lang === 'ar'
                ? 'الدفع عند الاستلام · إنستا باي · فودافون كاش · بطاقات بنكية (تجريبي)'
                : 'Cash on Delivery · InstaPay · Vodafone Cash · Visa & Mastercard (Demo)'}
            </p>
            <p className="text-xs text-zinc-500">
              {lang === 'ar' ? 'القاهرة · الجيزة · الإسكندرية · جميع المحافظات' : 'Cairo · Giza · Alexandria · Nationwide'}
            </p>
          </div>
        </div>

        <div className="border-t border-zinc-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>© {new Date().getFullYear()} TECHZONE Egypt</span>
            <span>EGP · {lang === 'ar' ? 'الأسعار بالجنيه المصري' : 'All prices in Egyptian Pounds'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
