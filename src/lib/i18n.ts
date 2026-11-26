import type { Language, OrderStatus, PaymentMethod } from '../types.ts';

export function formatEgp(amount: number, lang: Language): string {
  const formatted = new Intl.NumberFormat('en-EG', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return lang === 'ar' ? `${formatted} ج.م` : `EGP ${formatted}`;
}

export function calculateDiscountPercent(price: number, previousPrice?: number | null): number | null {
  if (!previousPrice || previousPrice <= price) return null;
  const pct = Math.round(((previousPrice - price) / previousPrice) * 100);
  return pct >= 1 ? pct : null;
}

export function isSafeImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { en: string; ar: string; stepIndex: number; tone: 'neutral' | 'amber' | 'emerald' | 'crimson' }
> = {
  pending: { en: 'Order Placed', ar: 'تم استلام الطلب', stepIndex: 0, tone: 'neutral' },
  confirmed: { en: 'Confirmed', ar: 'تم التأكيد', stepIndex: 1, tone: 'amber' },
  packed: { en: 'Packed at Hub', ar: 'تم التغليف بالمخزن', stepIndex: 2, tone: 'amber' },
  in_transit: { en: 'In Transit', ar: 'قيد الشحن', stepIndex: 3, tone: 'amber' },
  out_for_delivery: { en: 'Out for Delivery', ar: 'خرج للتوصيل', stepIndex: 4, tone: 'amber' },
  delivered: { en: 'Delivered', ar: 'تم التوصيل', stepIndex: 5, tone: 'emerald' },
  cancelled: { en: 'Cancelled', ar: 'ملغي', stepIndex: -1, tone: 'crimson' },
};

export const PAYMENT_LABELS: Record<PaymentMethod, { en: string; ar: string; descEn: string; descAr: string }> = {
  cod: {
    en: 'Cash on Delivery',
    ar: 'الدفع عند الاستلام',
    descEn: 'Pay in EGP cash or mobile POS when your courier arrives.',
    descAr: 'ادفع نقداً بالجنيه المصري أو بالبطاقة عند استلام الشحنة.',
  },
  instapay: {
    en: 'InstaPay Egypt',
    ar: 'إنستا باي مصر',
    descEn: 'Demo instant bank transfer via IPA handle.',
    descAr: 'تحويل بنكي فوري تجريبي عبر عنوان إنستا باي.',
  },
  vodafone_cash: {
    en: 'Vodafone Cash',
    ar: 'فودافون كاش',
    descEn: 'Demo mobile wallet confirmation for Egyptian lines.',
    descAr: 'دفع تجريبي عبر محفظة فودافون كاش للأرقام المصرية.',
  },
  card: {
    en: 'Credit / Debit Card',
    ar: 'بطاقة بنكية (فيزا / ماستركارد)',
    descEn: 'Demo checkout simulation — no real card is charged.',
    descAr: 'محاكاة دفع تجريبية — لن يتم خصم أي مبلغ فعلي.',
  },
};

export const COPY = {
  en: {
    promoStrip: 'Free express shipping across Egypt on orders above EGP 5,000 · Official local warranty',
    deliverTo: 'Deliver to',
    searchPlaceholder: 'Search smartphones, laptops, headphones, brands...',
    account: 'Account',
    signIn: 'Sign In',
    adminPanel: 'Admin Panel',
    wishlist: 'Wishlist',
    cart: 'Cart',
    allProducts: 'All Electronics',
    deals: 'Top Deals',
    shopNow: 'Explore Flagships',
    viewDeals: 'Browse Deals',
    heroKicker: 'TECHZONE Egypt · Official Local Warranty',
    heroTitle: 'Flagship electronics, priced transparently in EGP.',
    heroSubtitle: 'Discover authentic smartphones, workstations, audio gear, and gaming hardware with fast governorate delivery and real-time dispatch tracking.',
    quickCategories: 'Shop by Category',
    featuredTitle: 'Featured Hardware',
    featuredSubtitle: 'Curated electronics ready for immediate Cairo & nationwide dispatch.',
    dealsTitle: 'Active Price Drops',
    dealsSubtitle: 'Verified savings calculated directly from previous catalog prices.',
    brandsTitle: 'Authorized & Popular Brands',
    trustWarrantyTitle: 'Egypt Local Warranty',
    trustWarrantyDesc: 'Every device ships sealed with a 12 to 24-month Egypt warranty.',
    trustDeliveryTitle: 'Nationwide Dispatch',
    trustDeliveryDesc: '1–2 day delivery to Cairo, Giza & Alexandria; 2–5 days across Egypt.',
    trustPaymentTitle: 'Flexible Egypt Checkout',
    trustPaymentDesc: 'Cash on Delivery, InstaPay, Vodafone Cash, and Card demo checkout.',
    trustSupportTitle: 'Direct Technical Support',
    trustSupportDesc: 'Message our Cairo specialists directly from your order dashboard.',
    addToCart: 'Add to Cart',
    outOfStock: 'Out of Stock',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    savePercent: (n: number) => `Save ${n}%`,
    filters: 'Filters',
    clearFilters: 'Reset Filters',
    sortBy: 'Sort by',
    sortFeatured: 'Featured',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sortRating: 'Highest Rated',
    priceRange: 'Max Price (EGP)',
    brand: 'Brand',
    category: 'Category',
    inStockOnly: 'In stock only',
    minRating: 'Minimum Rating',
    showingResults: (n: number) => `${n} products`,
    noProductsTitle: 'No matching electronics found',
    noProductsDesc: 'Try adjusting your search query or clearing active filters.',
    demoDataNote: 'Sample starter catalog — customize prices, inventory, and images anytime in the Admin Panel.',
    backToStore: 'Back to Storefront',
    specifications: 'Technical Specifications',
    warranty: 'Warranty & Returns',
    returnPolicy: '14-day unopened replacement policy across Egypt.',
    relatedProducts: 'Related Electronics',
    checkoutDemoNotice: 'Demo Checkout — No real payment is processed. Your order is recorded immediately for live tracking.',
    subtotal: 'Subtotal',
    shipping: 'Delivery Fee',
    free: 'Free',
    total: 'Total',
    proceedCheckout: 'Proceed to Checkout',
    emptyCart: 'Your shopping cart is empty',
    emptyCartDesc: 'Add smartphones, laptops, or accessories to start your order.',
    emptyWishlist: 'Your wishlist is empty',
    emptyWishlistDesc: 'Tap the heart icon on any product to save it here.',
  },
  ar: {
    promoStrip: 'شحن سريع مجاني داخل مصر للطلبات فوق 5,000 ج.م · ضمان محلي معتمد',
    deliverTo: 'التوصيل إلى',
    searchPlaceholder: 'ابحث عن هواتف، لابتوب، سماعات، أو ماركات...',
    account: 'حسابي',
    signIn: 'تسجيل الدخول',
    adminPanel: 'لوحة الإدارة',
    wishlist: 'المفضلة',
    cart: 'السلة',
    allProducts: 'كل الإلكترونيات',
    deals: 'أقوى العروض',
    shopNow: 'تصفح أحدث الأجهزة',
    viewDeals: 'استعرض العروض',
    heroKicker: 'تيك زون مصر · ضمان محلي معتمد',
    heroTitle: 'أحدث الإلكترونيات بأسعار واضحة بالجنيه المصري.',
    heroSubtitle: 'اكتشف الهواتف الرائدة وأجهزة اللابتوب والصوتيات والألعاب مع شحن سريع لجميع محافظات مصر وتتبع لحظي للطلبات.',
    quickCategories: 'تسوق حسب القسم',
    featuredTitle: 'أجهزة مختارة',
    featuredSubtitle: 'إلكترونيات أصلية جاهزة للشحن الفوري من مركز القاهرة لجميع المحافظات.',
    dealsTitle: 'تخفيضات حالية',
    dealsSubtitle: 'نسب خصم حقيقية محسوبة مباشرة من السعر السابق في المتجر.',
    brandsTitle: 'أشهر الماركات العالمية',
    trustWarrantyTitle: 'ضمان محلي في مصر',
    trustWarrantyDesc: 'جميع الأجهزة تصلك بختم المصنع مع ضمان من 12 إلى 24 شهراً.',
    trustDeliveryTitle: 'شحن لكل المحافظات',
    trustDeliveryDesc: 'توصيل خلال 1-2 يوم للقاهرة والجيزة والإسكندرية و2-5 أيام لباقي المحافظات.',
    trustPaymentTitle: 'خيارات دفع مصرية مرنة',
    trustPaymentDesc: 'الدفع عند الاستلام، إنستا باي، فودافون كاش، والبطاقات البنكية.',
    trustSupportTitle: 'دعم فني مباشر',
    trustSupportDesc: 'تواصل مباشرة مع فريق الدعم بالقاهرة من داخل لوحة طلباتك.',
    addToCart: 'أضف إلى السلة',
    outOfStock: 'غير متوفر',
    inStock: 'متوفر',
    lowStock: 'كمية محدودة',
    savePercent: (n: number) => `وفر ${n}%`,
    filters: 'تصفية النتائج',
    clearFilters: 'إعادة ضبط الفلاتر',
    sortBy: 'ترتيب حسب',
    sortFeatured: 'المميزة',
    sortPriceAsc: 'السعر: من الأقل للأعلى',
    sortPriceDesc: 'السعر: من الأعلى للأقل',
    sortRating: 'الأعلى تقييماً',
    priceRange: 'الحد الأقصى للسعر (ج.م)',
    brand: 'الماركة',
    category: 'القسم',
    inStockOnly: 'المتوفر بالمخزون فقط',
    minRating: 'أقل تقييم',
    showingResults: (n: number) => `${n} منتج`,
    noProductsTitle: 'لم يتم العثور على منتجات مطابقة',
    noProductsDesc: 'جرّب تعديل كلمة البحث أو إزالة بعض الفلاتر.',
    demoDataNote: 'كتالوج تجريبي ابتدائي — يمكنك تعديل الأسعار والمخزون والصور في أي وقت من لوحة الإدارة.',
    backToStore: 'العودة للمتجر',
    specifications: 'المواصفات التقنية',
    warranty: 'الضمان والاستبدال',
    returnPolicy: 'سياسة استبدال خلال 14 يوماً للأجهزة المغلقة في مصر.',
    relatedProducts: 'أجهزة مشابهة',
    checkoutDemoNotice: 'عملية دفع تجريبية — لن يتم خصم أي مبلغ فعلي، وسيتم إنشاء طلبك فوراً للتتبع اللحظي.',
    subtotal: 'المجموع الفرعي',
    shipping: 'رسوم التوصيل',
    free: 'مجاني',
    total: 'الإجمالي',
    proceedCheckout: 'إتمام الطلب',
    emptyCart: 'سلة التسوق فارغة',
    emptyCartDesc: 'أضف هواتف أو أجهزة لابتوب أو ملحقات لبدء طلبك.',
    emptyWishlist: 'قائمة المفضلة فارغة',
    emptyWishlistDesc: 'اضغط على أيقونة القلب في أي منتج لحفظه هنا.',
  },
} as const;
