import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CartItem, Language, Order, Product, UserProfile } from './types.ts';
import { api, setAuthToken } from './lib/api.ts';
import { StorefrontView } from './components/StorefrontView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { AuthView } from './components/AuthView.tsx';
import { CustomerDashboard } from './components/CustomerDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

type AppView = 'storefront' | 'product' | 'auth' | 'account' | 'admin';

export default function App() {
  const [view, setView] = useState<AppView>('storefront');
  const [lang, setLang] = useState<Language>('en');
  const [selectedGovernorate, setSelectedGovernorate] = useState('Cairo');
  const [supabaseConnected, setSupabaseConnected] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [highlightOrderId, setHighlightOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  // Keep HTML dir & lang attributes synced for seamless RTL/LTR bilingual layout
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      const { products: fetched } = await api.getProducts(false);
      setProducts(fetched);
    } catch (err) {
      console.error('Failed to load catalog:', err);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
    api
      .getPublicConfig()
      .then((cfg) => setSupabaseConnected(cfg.supabaseConnected))
      .catch(() => {});
  }, [refreshProducts]);

  // Role-based redirect after login or account creation
  const handleAuthenticated = async (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    if (authenticatedUser.preferredLanguage) {
      setLang(authenticatedUser.preferredLanguage);
    }
    if (authenticatedUser.governorate) {
      setSelectedGovernorate(authenticatedUser.governorate);
    }

    if (authenticatedUser.role === 'admin') {
      setView('admin');
      return;
    }

    // Customer account -> redirect directly to main storefront website & sync wishlist
    try {
      const { productIds } = await api.getWishlist();
      setWishlistIds((prev) => Array.from(new Set([...prev, ...productIds])));
    } catch {
      // ignore wishlist sync error
    }
    setView('storefront');
    showToast(
      lang === 'ar'
        ? `مرحباً ${authenticatedUser.fullName}`
        : `Welcome back, ${authenticatedUser.fullName}`,
    );
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setUser(null);
    setWishlistIds([]);
    setView('storefront');
    showToast(lang === 'ar' ? 'تم تسجيل الخروج.' : 'Signed out.');
  };

  const handleToggleWishlist = async (productId: string) => {
    const exists = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
    if (user) {
      try {
        if (exists) {
          await api.removeFromWishlist(productId);
        } else {
          await api.addToWishlist(productId);
        }
      } catch {
        // revert silently if needed
      }
    }
  };

  const handleAddToCart = (
    product: Product,
    quantity = 1,
    selectedVariants: Record<string, string> = {},
  ) => {
    setCart((prev) => {
      const existing = prev.find((it) => it.productId === product.id);
      if (existing) {
        return prev.map((it) =>
          it.productId === product.id
            ? {
                ...it,
                product,
                quantity: Math.min(product.stock || 10, it.quantity + quantity),
                selectedVariants:
                  Object.keys(selectedVariants).length > 0
                    ? selectedVariants
                    : it.selectedVariants,
              }
            : it,
        );
      }
      return [...prev, { productId: product.id, product, quantity, selectedVariants }];
    });
    showToast(
      lang === 'ar'
        ? `تمت إضافة ${product.nameAr} إلى السلة`
        : `Added ${product.nameEn} to cart`,
    );
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) =>
          it.productId === productId ? { ...it, quantity: it.quantity + delta } : it,
        )
        .filter((it) => it.quantity > 0),
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((it) => it.productId !== productId));
  };

  const handleMoveToWishlist = (productId: string) => {
    if (!wishlistIds.includes(productId)) {
      handleToggleWishlist(productId);
    }
    handleRemoveCartItem(productId);
  };

  const handleOrderCreated = (order: Order) => {
    setHighlightOrderId(order.id);
    refreshProducts();
    setView('account');
  };

  const activeProduct = useMemo(
    () => products.find((p) => p.id === activeProductId) || null,
    [products, activeProductId],
  );

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return products
      .filter((p) => p.id !== activeProduct.id && p.category === activeProduct.category)
      .slice(0, 4);
  }, [products, activeProduct]);

  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds],
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  if (view === 'admin' && user?.role === 'admin') {
    return (
      <AdminDashboard
        user={user}
        lang={lang}
        supabaseConnected={supabaseConnected}
        onLanguageChange={setLang}
        onProductsChanged={refreshProducts}
        onViewStorefront={() => setView('storefront')}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900">
      {view === 'auth' && (
        <AuthView
          lang={lang}
          onAuthenticated={handleAuthenticated}
          onBackToStore={() => setView('storefront')}
        />
      )}

      {view === 'account' && user && (
        <CustomerDashboard
          user={user}
          lang={lang}
          highlightOrderId={highlightOrderId}
          onUserUpdated={setUser}
          onLanguageChange={setLang}
          onBackToStore={() => setView('storefront')}
          onSignOut={handleSignOut}
        />
      )}

      {view === 'product' && activeProduct && (
        <ProductDetailView
          product={activeProduct}
          relatedProducts={relatedProducts}
          lang={lang}
          selectedGovernorate={selectedGovernorate}
          wishlistIds={wishlistIds}
          onBack={() => setView('storefront')}
          onSelectProduct={(p) => {
            setActiveProductId(p.id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
        />
      )}

      {view === 'storefront' && (
        <StorefrontView
          products={products}
          loading={productsLoading}
          lang={lang}
          user={user}
          selectedGovernorate={selectedGovernorate}
          wishlistIds={wishlistIds}
          cartCount={cartCount}
          onLanguageChange={setLang}
          onGovernorateChange={setSelectedGovernorate}
          onSelectProduct={(p) => {
            setActiveProductId(p.id);
            setView('product');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleWishlist={handleToggleWishlist}
          onQuickAdd={(p) => handleAddToCart(p, 1, {})}
          onOpenCart={() => setCartOpen(true)}
          onOpenWishlist={() => setWishlistOpen(true)}
          onOpenAuth={() => setView('auth')}
          onOpenAccount={() => {
            setHighlightOrderId(null);
            setView('account');
          }}
          onOpenAdmin={() => setView('admin')}
        />
      )}

      {/* Drawers */}
      <CartCheckoutDrawer
        open={cartOpen}
        lang={lang}
        items={cart}
        user={user}
        selectedGovernorate={selectedGovernorate}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onMoveToWishlist={handleMoveToWishlist}
        onClearCart={() => setCart([])}
        onRequireAuth={() => setView('auth')}
        onOrderCreated={handleOrderCreated}
      />

      <WishlistDrawer
        open={wishlistOpen}
        lang={lang}
        products={wishlistedProducts}
        onClose={() => setWishlistOpen(false)}
        onRemove={handleToggleWishlist}
        onAddToCart={(p) => handleAddToCart(p, 1, {})}
        onSelectProduct={(p) => {
          setActiveProductId(p.id);
          setView('product');
        }}
      />

      {/* Non-intrusive Action Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 end-5 z-50 px-4 py-3 rounded-xl bg-zinc-950 text-white text-xs font-semibold shadow-lg border border-zinc-800 max-w-xs"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
