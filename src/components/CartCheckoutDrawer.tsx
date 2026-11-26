import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type { CartItem, Language, Order, PaymentMethod, UserProfile } from '../types.ts';
import { EGYPT_GOVERNORATES, FREE_SHIPPING_THRESHOLD_EGP } from '../data/seedCatalog.ts';
import { COPY, PAYMENT_LABELS, formatEgp } from '../lib/i18n.ts';
import { api } from '../lib/api.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface CartCheckoutDrawerProps {
  open: boolean;
  lang: Language;
  items: CartItem[];
  user: UserProfile | null;
  selectedGovernorate: string;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onMoveToWishlist: (productId: string) => void;
  onClearCart: () => void;
  onRequireAuth: () => void;
  onOrderCreated: (order: Order) => void;
}

export function CartCheckoutDrawer({
  open,
  lang,
  items,
  user,
  selectedGovernorate,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onMoveToWishlist,
  onClearCart,
  onRequireAuth,
  onOrderCreated,
}: CartCheckoutDrawerProps) {
  const t = COPY[lang];
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [governorate, setGovernorate] = useState(selectedGovernorate || 'Cairo');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open) {
      setError('');
      setGovernorate(user?.governorate || selectedGovernorate || 'Cairo');
      if (user) {
        setShippingName(user.fullName || '');
        setShippingPhone(user.phone || '');
        setCity(user.city || '');
        setAddress(user.address || '');
      }
      if (step === 'confirmed' && items.length > 0) {
        setStep('cart');
      }
    }
  }, [open, user, selectedGovernorate]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, it) => sum + it.product.priceEgp * it.quantity, 0);
  const govInfo = EGYPT_GOVERNORATES.find((g) => g.id === governorate) || EGYPT_GOVERNORATES[0];
  const shippingFee =
    items.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : govInfo.shippingFeeEgp;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - subtotal);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const { order } = await api.createOrder({
        paymentMethod,
        shippingName,
        shippingPhone,
        shippingGovernorate: governorate,
        shippingCity: city,
        shippingAddress: address,
        items: items.map((it) => ({
          productId: it.productId,
          quantity: it.quantity,
          selectedVariants: it.selectedVariants,
        })),
      });
      setCreatedOrder(order);
      onClearCart();
      setStep('confirmed');
    } catch (err: any) {
      setError(err?.message || 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.cart}
    >
      <div className="flex-1" onClick={onClose} />
      <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-s border-zinc-200">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-bold text-zinc-900">
              {step === 'cart'
                ? `${t.cart} (${items.reduce((s, i) => s + i.quantity, 0)})`
                : step === 'checkout'
                  ? lang === 'ar'
                    ? 'إتمام الطلب (مصر)'
                    : 'Egypt Checkout'
                  : lang === 'ar'
                    ? 'تم تأكيد الطلب'
                    : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-zinc-900">{t.emptyCart}</h3>
                  <p className="text-sm text-zinc-500 mt-1">{t.emptyCartDesc}</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Free shipping meter */}
                  <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-700">
                    {remainingForFree === 0 ? (
                      <div className="flex items-center gap-2 text-emerald-700 font-medium">
                        <Truck className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'طلبك مؤهل للشحن السريع المجاني داخل مصر!'
                            : 'Your order qualifies for Free Express Shipping across Egypt!'}
                        </span>
                      </div>
                    ) : (
                      <span>
                        {lang === 'ar'
                          ? `أضف بقيمة ${formatEgp(remainingForFree, lang)} للحصول على شحن مجاني.`
                          : `Add ${formatEgp(remainingForFree, lang)} more for free nationwide shipping.`}
                      </span>
                    )}
                  </div>

                  {/* Line items */}
                  <div className="divide-y divide-zinc-100">
                    {items.map((item) => {
                      const title = lang === 'ar' ? item.product.nameAr : item.product.nameEn;
                      return (
                        <div key={item.productId} className="py-4 flex gap-3.5">
                          <div className="w-20 h-16 rounded-lg overflow-hidden border border-zinc-200 shrink-0">
                            <ProductVisual
                              imageUrl={item.product.imageUrl}
                              artworkKey={item.product.artworkKey}
                              alt={title}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-semibold text-zinc-900 line-clamp-2 leading-snug">
                              {title}
                            </h3>
                            {Object.keys(item.selectedVariants).length > 0 && (
                              <div className="text-xs text-zinc-500 mt-0.5 truncate">
                                {Object.values(item.selectedVariants).join(' · ')}
                              </div>
                            )}
                            <div className="font-mono text-sm font-bold text-zinc-900 mt-1.5 tabular-nums">
                              {formatEgp(item.product.priceEgp * item.quantity, lang)}
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-2.5">
                              <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                                <button
                                  type="button"
                                  aria-label="Decrease"
                                  onClick={() => onUpdateQty(item.productId, -1)}
                                  className="w-8 h-8 flex items-center justify-center text-zinc-600 hover:text-zinc-950"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase"
                                  onClick={() => onUpdateQty(item.productId, 1)}
                                  className="w-8 h-8 flex items-center justify-center text-zinc-600 hover:text-zinc-950"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onMoveToWishlist(item.productId)}
                                  className="text-xs text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1"
                                >
                                  <Heart className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'للمفضلة' : 'Save'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.productId)}
                                  aria-label="Remove item"
                                  className="text-zinc-400 hover:text-red-600 p-1"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {t.checkoutDemoNotice}
              </div>

              {!user && (
                <div className="p-4 rounded-xl bg-zinc-900 text-white text-sm space-y-2">
                  <p>
                    {lang === 'ar'
                      ? 'سجّل الدخول أو أنشئ حساباً لحفظ طلبك وتتبع حالة التوصيل لحظياً.'
                      : 'Sign in or create a customer account to track your delivery in real time.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequireAuth();
                    }}
                    className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs hover:bg-amber-400"
                  >
                    {lang === 'ar' ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Create Account'}
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-zinc-900">
                  {lang === 'ar' ? '1. عنوان التوصيل في مصر' : '1. Egypt Delivery Details'}
                </h3>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    {lang === 'ar' ? 'الاسم الكامل' : 'Recipient Full Name'}
                  </label>
                  <input
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder={lang === 'ar' ? 'أحمد محمد' : 'Ahmed Mohamed'}
                    className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">
                      {lang === 'ar' ? 'رقم الهاتف المصري' : 'Egypt Mobile Number'}
                    </label>
                    <input
                      required
                      value={shippingPhone}
                      onChange={(e) => setShippingPhone(e.target.value)}
                      placeholder="+20 100 000 0000"
                      className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">
                      {lang === 'ar' ? 'المحافظة' : 'Governorate'}
                    </label>
                    <select
                      value={governorate}
                      onChange={(e) => setGovernorate(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {EGYPT_GOVERNORATES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {lang === 'ar' ? g.nameAr : g.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    {lang === 'ar' ? 'المدينة / الحي' : 'District / Area'}
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={lang === 'ar' ? 'المعادي، التجمع الخامس، سموحة...' : 'Maadi, 5th Settlement, Smouha...'}
                    className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    {lang === 'ar' ? 'العنوان بالتفصيل' : 'Street Address & Building'}
                  </label>
                  <input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم الشارع، رقم العمارة، الدور' : 'Street name, building no., apartment'}
                    className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-zinc-900">
                  {lang === 'ar' ? '2. طريقة الدفع' : '2. Payment Option (Demo)'}
                </h3>

                <div className="grid grid-cols-1 gap-2.5">
                  {(['cod', 'instapay', 'vodafone_cash', 'card'] as PaymentMethod[]).map((method) => {
                    const meta = PAYMENT_LABELS[method];
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`p-3.5 rounded-xl border text-start transition-colors flex items-start gap-3 ${
                          active
                            ? 'border-zinc-900 bg-zinc-50'
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="mt-0.5 text-amber-600 shrink-0">
                          {method === 'cod' && <Truck className="w-4 h-4" />}
                          {method === 'instapay' && <Wallet className="w-4 h-4" />}
                          {method === 'vodafone_cash' && <Smartphone className="w-4 h-4" />}
                          {method === 'card' && <CreditCard className="w-4 h-4" />}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-zinc-900">
                            {lang === 'ar' ? meta.ar : meta.en}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">
                            {lang === 'ar' ? meta.descAr : meta.descEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          )}

          {step === 'confirmed' && createdOrder && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-xl font-bold text-zinc-900">
                {lang === 'ar' ? 'تم استلام طلبك بنجاح' : 'Order Placed Successfully'}
              </h3>
              <p className="text-sm text-zinc-600">
                {lang === 'ar'
                  ? `رقم الطلب ${createdOrder.orderNumber} — جاري تجهيز الشحنة إلى ${createdOrder.shippingGovernorate}.`
                  : `Order ${createdOrder.orderNumber} — Preparing dispatch to ${createdOrder.shippingGovernorate}.`}
              </p>
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-start text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-zinc-500">{lang === 'ar' ? 'رقم الطلب' : 'Order ID'}</span>
                  <span className="font-mono font-semibold">{createdOrder.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">{t.total}</span>
                  <span className="font-mono font-bold">
                    {formatEgp(createdOrder.totalEgp, lang)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">
                    {lang === 'ar' ? 'التسليم المتوقع' : 'Estimated Delivery'}
                  </span>
                  <span className="font-medium">{createdOrder.estimatedDelivery}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onOrderCreated(createdOrder);
                  setStep('cart');
                  onClose();
                }}
                className="w-full min-h-[44px] rounded-lg bg-zinc-900 text-white font-semibold text-sm hover:bg-zinc-800 transition-colors"
              >
                {lang === 'ar' ? 'تتبع حالة الطلب الآن' : 'Track Live Order Status'}
              </button>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="p-6 border-t border-zinc-200 bg-zinc-50 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>{t.subtotal}</span>
                <span className="font-mono tabular-nums">{formatEgp(subtotal, lang)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>
                  {t.shipping} ({lang === 'ar' ? govInfo.nameAr : govInfo.nameEn})
                </span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? t.free : formatEgp(shippingFee, lang)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-zinc-900 pt-2 border-t border-zinc-200">
                <span>{t.total}</span>
                <span className="font-mono tabular-nums">{formatEgp(total, lang)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full min-h-[46px] rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors"
              >
                {t.proceedCheckout}
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 min-h-[46px] rounded-lg border border-zinc-300 bg-white text-zinc-700 font-semibold text-sm hover:bg-zinc-50"
                >
                  {lang === 'ar' ? 'رجوع' : 'Back'}
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !user}
                  className="flex-1 min-h-[46px] rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {submitting
                    ? lang === 'ar'
                      ? 'جاري تأكيد الطلب...'
                      : 'Placing Order...'
                    : lang === 'ar'
                      ? `تأكيد الطلب · ${formatEgp(total, lang)}`
                      : `Confirm Demo Order · ${formatEgp(total, lang)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
