import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  LifeBuoy,
  LogOut,
  Package,
  Send,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import type { Language, Order, OrderStatus, SupportTicket, UserProfile } from '../types.ts';
import { EGYPT_GOVERNORATES } from '../data/seedCatalog.ts';
import { ORDER_STATUS_META, PAYMENT_LABELS, formatEgp } from '../lib/i18n.ts';
import { api } from '../lib/api.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface CustomerDashboardProps {
  user: UserProfile;
  lang: Language;
  initialTab?: 'orders' | 'profile' | 'support';
  highlightOrderId?: string | null;
  onUserUpdated: (user: UserProfile) => void;
  onLanguageChange: (lang: Language) => void;
  onBackToStore: () => void;
  onSignOut: () => void;
}

const DELIVERY_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'in_transit',
  'out_for_delivery',
  'delivered',
];

export function CustomerDashboard({
  user,
  lang,
  initialTab = 'orders',
  highlightOrderId,
  onUserUpdated,
  onLanguageChange,
  onBackToStore,
  onSignOut,
}: CustomerDashboardProps) {
  const [tab, setTab] = useState<'orders' | 'profile' | 'support'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(highlightOrderId || null);
  const [ordersLoading, setOrdersLoading] = useState(true);

  // Profile form
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [governorate, setGovernorate] = useState(user.governorate);
  const [city, setCity] = useState(user.city);
  const [address, setAddress] = useState(user.address);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(user.preferredLanguage);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  // Support tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    setOrdersLoading(true);
    api
      .getMyOrders()
      .then(({ orders: fetched }) => {
        if (!active) return;
        setOrders(fetched);
        if (highlightOrderId) {
          setSelectedOrderId(highlightOrderId);
        } else if (fetched.length > 0) {
          setSelectedOrderId((prev) => prev || fetched[0].id);
        }
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    setTicketsLoading(true);
    api
      .getMySupportTickets()
      .then(({ tickets: fetched }) => {
        if (active) setTickets(fetched);
      })
      .finally(() => {
        if (active) setTicketsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [highlightOrderId]);

  // Real-time SSE listener for live delivery status updates
  useEffect(() => {
    let source: EventSource | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { ticket } = await api.getSseTicket();
        if (cancelled) return;
        source = new EventSource(`/api/orders/stream?ticket=${encodeURIComponent(ticket)}`);
        source.addEventListener('order-updated', (ev) => {
          try {
            const updated = JSON.parse((ev as MessageEvent).data) as Order;
            setOrders((prev) => {
              const exists = prev.some((o) => o.id === updated.id);
              if (exists) {
                return prev.map((o) => (o.id === updated.id ? updated : o));
              }
              return [updated, ...prev];
            });
          } catch {
            // ignore malformed event
          }
        });
      } catch {
        // SSE optional fallback
      }
    };

    connect();
    return () => {
      cancelled = true;
      source?.close();
    };
  }, [user.id]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || orders[0] || null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSavedMsg('');
    try {
      const { user: updated } = await api.updateProfile({
        fullName,
        phone,
        governorate,
        city,
        address,
        preferredLanguage,
      });
      onUserUpdated(updated);
      onLanguageChange(updated.preferredLanguage);
      setProfileSavedMsg(
        lang === 'ar' ? 'تم حفظ إعدادات حسابك بنجاح.' : 'Profile settings updated successfully.',
      );
      setTimeout(() => setProfileSavedMsg(''), 3000);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setTicketSubmitting(true);
    try {
      const { ticket } = await api.createSupportTicket({
        subject,
        message,
        orderNumber: orderRef || undefined,
      });
      setTickets((prev) => [ticket, ...prev]);
      setSubject('');
      setOrderRef('');
      setMessage('');
    } finally {
      setTicketSubmitting(false);
    }
  };

  const handleReplyTicket = async (ticketId: string) => {
    const body = (replyDrafts[ticketId] || '').trim();
    if (!body) return;
    const { ticket } = await api.replyToMySupportTicket(ticketId, body);
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? ticket : t)));
    setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Top breadcrumb & return bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200 mb-6">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 mb-2"
          >
            {lang === 'ar' ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
            <span>{lang === 'ar' ? 'العودة إلى المتجر' : 'Back to Storefront'}</span>
          </button>
          <h1 className="text-2xl font-bold text-zinc-900">
            {lang === 'ar' ? `مرحباً، ${user.fullName}` : `Welcome, ${user.fullName}`}
          </h1>
          <p className="text-sm text-zinc-500">
            {user.email} · {user.governorate}
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Clean Sidebar Nav */}
        <aside className="lg:col-span-3 bg-white border border-zinc-200 rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 whitespace-nowrap transition-colors ${
              tab === 'orders'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'الطلبات والتتبع اللحظي' : 'Orders & Live Tracking'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 whitespace-nowrap transition-colors ${
              tab === 'profile'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'إعدادات الحساب' : 'Profile Settings'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('support')}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 whitespace-nowrap transition-colors ${
              tab === 'support'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <LifeBuoy className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'الدعم الفني المباشر' : 'Direct Support'}</span>
          </button>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {tab === 'orders' && (
            <>
              {ordersLoading ? (
                <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-sm text-zinc-500">
                  {lang === 'ar' ? 'جاري تحميل طلباتك...' : 'Loading your order history...'}
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
                  <Package className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                  <h2 className="text-base font-bold text-zinc-900">
                    {lang === 'ar' ? 'لا توجد طلبات حتى الآن' : 'No orders yet'}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-1 mb-5">
                    {lang === 'ar'
                      ? 'عندما تطلب أي منتج من تيك زون، سيظهر هنا مع التتبع اللحظي لحالة الشحن.'
                      : 'Once you place an order on TECHZONE, live delivery milestones appear here.'}
                  </p>
                  <button
                    type="button"
                    onClick={onBackToStore}
                    className="min-h-[42px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm"
                  >
                    {lang === 'ar' ? 'تصفح المتجر' : 'Browse Storefront'}
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Order Selector Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {orders.map((ord) => {
                      const meta = ORDER_STATUS_META[ord.status];
                      const isSelected = selectedOrder?.id === ord.id;
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setSelectedOrderId(ord.id)}
                          className={`p-4 rounded-xl border text-start transition-colors ${
                            isSelected
                              ? 'bg-white border-zinc-900 shadow-sm'
                              : 'bg-white border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-bold text-zinc-900">
                              {ord.orderNumber}
                            </span>
                            <span
                              className={`text-xs font-semibold inline-flex items-center gap-1 ${
                                meta.tone === 'emerald'
                                  ? 'text-emerald-700'
                                  : meta.tone === 'crimson'
                                    ? 'text-red-600'
                                    : 'text-amber-700'
                              }`}
                            >
                              {ord.status === 'delivered' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : ord.status === 'cancelled' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Truck className="w-3.5 h-3.5" />
                              )}
                              <span>{lang === 'ar' ? meta.ar : meta.en}</span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-2 text-xs text-zinc-500">
                            <span>
                              {new Date(ord.createdAt).toLocaleDateString()} · {ord.items.length}{' '}
                              {lang === 'ar' ? 'منتج' : 'item(s)'}
                            </span>
                            <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                              {formatEgp(ord.totalEgp, lang)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Order Detail & Real-Time Milestone Tracker */}
                  {selectedOrder && (
                    <section className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-100">
                        <div>
                          <div className="text-xs text-zinc-500 mb-1">
                            {lang === 'ar' ? 'التتبع اللحظي للطلب' : 'Real-Time Order Fulfillment'}
                          </div>
                          <h2 className="font-mono text-xl font-bold text-zinc-900">
                            {selectedOrder.orderNumber}
                          </h2>
                          <p className="text-xs text-zinc-500 mt-1">
                            {selectedOrder.shippingAddress}, {selectedOrder.shippingCity},{' '}
                            {selectedOrder.shippingGovernorate} · {selectedOrder.shippingPhone}
                          </p>
                        </div>

                        <div className="text-end">
                          <div className="font-mono text-lg font-bold text-zinc-900 tabular-nums">
                            {formatEgp(selectedOrder.totalEgp, lang)}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {lang === 'ar'
                              ? PAYMENT_LABELS[selectedOrder.paymentMethod].ar
                              : PAYMENT_LABELS[selectedOrder.paymentMethod].en}
                          </div>
                        </div>
                      </div>

                      {/* Step-by-step Milestone Stepper (No Map, per preference) */}
                      {selectedOrder.status === 'cancelled' ? (
                        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2.5">
                          <XCircle className="w-5 h-5 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? 'تم إلغاء هذا الطلب. تواصل مع الدعم الفني لأي استفسار.'
                              : 'This order was cancelled. Contact Direct Support if you need assistance.'}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                            {DELIVERY_STEPS.map((st, idx) => {
                              const currentIdx = ORDER_STATUS_META[selectedOrder.status].stepIndex;
                              const done = idx <= currentIdx;
                              const isCurrent = idx === currentIdx;
                              const meta = ORDER_STATUS_META[st];
                              return (
                                <div
                                  key={st}
                                  className={`p-3 rounded-xl border text-xs transition-colors ${
                                    isCurrent
                                      ? 'border-amber-500 bg-amber-50/70'
                                      : done
                                        ? 'border-zinc-900 bg-zinc-900 text-white'
                                        : 'border-zinc-200 bg-zinc-50 text-zinc-400'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="font-mono text-[11px] font-semibold">
                                      0{idx + 1}
                                    </span>
                                    {done && (
                                      <Check
                                        className={`w-3.5 h-3.5 ${isCurrent ? 'text-amber-700' : 'text-amber-400'}`}
                                      />
                                    )}
                                  </div>
                                  <div
                                    className={`font-semibold leading-tight ${
                                      isCurrent
                                        ? 'text-zinc-900'
                                        : done
                                          ? 'text-white'
                                          : 'text-zinc-500'
                                    }`}
                                  >
                                    {lang === 'ar' ? meta.ar : meta.en}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Chronological Hub & Courier Updates */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold text-zinc-900">
                          {lang === 'ar' ? 'سجل التحديثات والشحن' : 'Dispatch & Courier Log'}
                        </h3>
                        <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl">
                          {[...selectedOrder.trackingHistory].reverse().map((ev, i) => (
                            <div
                              key={`${ev.timestamp}-${i}`}
                              className="p-3.5 flex flex-wrap items-start justify-between gap-2 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-zinc-900">
                                  {lang === 'ar'
                                    ? ORDER_STATUS_META[ev.status].ar
                                    : ORDER_STATUS_META[ev.status].en}{' '}
                                  ·{' '}
                                  <span className="font-normal text-zinc-600">
                                    {lang === 'ar' ? ev.locationAr : ev.locationEn}
                                  </span>
                                </div>
                                <div className="text-zinc-600 mt-0.5">
                                  {lang === 'ar' ? ev.noteAr : ev.noteEn}
                                </div>
                              </div>
                              <div className="font-mono text-zinc-400 flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3" />
                                <span>{new Date(ev.timestamp).toLocaleString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Ordered Items */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold text-zinc-900">
                          {lang === 'ar' ? 'المنتجات في هذا الطلب' : 'Order Items'}
                        </h3>
                        <div className="divide-y divide-zinc-100">
                          {selectedOrder.items.map((item) => {
                            const name = lang === 'ar' ? item.productNameAr : item.productNameEn;
                            return (
                              <div key={item.id} className="py-3 flex items-center gap-3.5">
                                <div className="w-16 h-12 rounded-lg overflow-hidden border border-zinc-200 shrink-0">
                                  <ProductVisual
                                    imageUrl={item.imageUrl}
                                    artworkKey={item.artworkKey}
                                    alt={name}
                                    className="w-full h-full"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-semibold text-zinc-900 truncate">
                                    {name}
                                  </div>
                                  <div className="text-xs text-zinc-500">
                                    Qty {item.quantity}
                                    {Object.keys(item.selectedVariants).length > 0 &&
                                      ` · ${Object.values(item.selectedVariants).join(' / ')}`}
                                  </div>
                                </div>
                                <div className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                                  {formatEgp(item.unitPriceEgp * item.quantity, lang)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              )}
            </>
          )}

          {tab === 'profile' && (
            <section className="bg-white border border-zinc-200 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-zinc-900 mb-1">
                {lang === 'ar' ? 'تحديث بيانات الحساب والعنوان' : 'Profile & Egypt Delivery Settings'}
              </h2>
              <p className="text-sm text-zinc-500 mb-6">
                {lang === 'ar'
                  ? 'تُستخدم هذه البيانات لتسريع عملية إتمام الطلب والتوصيل.'
                  : 'Used to pre-fill your Egyptian checkout address and language preference.'}
              </p>

              {profileSavedMsg && (
                <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                  {profileSavedMsg}
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      {lang === 'ar' ? 'رقم الهاتف' : 'Egypt Phone'}
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      {lang === 'ar' ? 'المحافظة' : 'Default Governorate'}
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
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      {lang === 'ar' ? 'الحي / المنطقة' : 'City / Area'}
                    </label>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    {lang === 'ar' ? 'العنوان بالتفصيل' : 'Street Address'}
                  </label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    {lang === 'ar' ? 'اللغة المفضلة' : 'Preferred Language'}
                  </label>
                  <div className="inline-flex p-1 bg-zinc-100 rounded-lg gap-1">
                    <button
                      type="button"
                      onClick={() => setPreferredLanguage('en')}
                      className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                        preferredLanguage === 'en' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreferredLanguage('ar')}
                      className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                        preferredLanguage === 'ar' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
                      }`}
                    >
                      العربية
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="min-h-[44px] px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {profileSaving
                    ? lang === 'ar'
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'حفظ التغييرات'
                      : 'Save Changes'}
                </button>
              </form>
            </section>
          )}

          {tab === 'support' && (
            <div className="space-y-6">
              {/* New Ticket Form */}
              <section className="bg-white border border-zinc-200 rounded-2xl p-6">
                <h2 className="text-lg font-bold text-zinc-900 mb-1">
                  {lang === 'ar' ? 'تواصل مع دعم تيك زون مباشرة' : 'Contact TECHZONE Support Directly'}
                </h2>
                <p className="text-sm text-zinc-500 mb-5">
                  {lang === 'ar'
                    ? 'أرسل استفسارك حول الطلبات أو الضمان وسيرد عليك فريقنا هنا.'
                    : 'Send a message about delivery, local warranty, or technical help — replies appear below.'}
                </p>

                <form onSubmit={handleCreateTicket} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {lang === 'ar' ? 'الموضوع' : 'Subject'}
                      </label>
                      <input
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder={
                          lang === 'ar' ? 'استفسار عن موعد التوصيل...' : 'Delivery time or warranty question...'
                        }
                        className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {lang === 'ar' ? 'ربط بطلب (اختياري)' : 'Related Order (Optional)'}
                      </label>
                      <select
                        value={orderRef}
                        onChange={(e) => setOrderRef(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="">{lang === 'ar' ? 'عام / بدون طلب محدد' : 'General Inquiry'}</option>
                        {orders.map((o) => (
                          <option key={o.id} value={o.orderNumber}>
                            {o.orderNumber} ({formatEgp(o.totalEgp, lang)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {lang === 'ar' ? 'الرسالة' : 'Message'}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        lang === 'ar' ? 'اكتب تفاصيل استفسارك هنا...' : 'Describe how our team can help...'
                      }
                      className="w-full p-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={ticketSubmitting}
                    className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-sm disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'إرسال للدعم' : 'Send to Support'}</span>
                  </button>
                </form>
              </section>

              {/* Ticket Threads */}
              <section className="space-y-4">
                <h3 className="text-base font-bold text-zinc-900">
                  {lang === 'ar' ? 'محادثات الدعم السابقة' : 'Your Support Conversations'}
                </h3>
                {ticketsLoading ? (
                  <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
                    {lang === 'ar' ? 'جاري التحميل...' : 'Loading tickets...'}
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
                    {lang === 'ar' ? 'لا توجد رسائل دعم بعد.' : 'No support conversations yet.'}
                  </div>
                ) : (
                  tickets.map((tkt) => (
                    <div
                      key={tkt.id}
                      className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900">{tkt.subject}</h4>
                          <div className="text-xs text-zinc-500">
                            {tkt.orderNumber ? `${tkt.orderNumber} · ` : ''}
                            {new Date(tkt.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            tkt.status === 'resolved'
                              ? 'text-emerald-700'
                              : tkt.status === 'replied'
                                ? 'text-amber-700'
                                : 'text-zinc-600'
                          }`}
                        >
                          {tkt.status === 'resolved'
                            ? lang === 'ar'
                              ? 'تم الحل'
                              : 'Resolved'
                            : tkt.status === 'replied'
                              ? lang === 'ar'
                                ? 'تم الرد من الإدارة'
                                : 'Support Replied'
                              : lang === 'ar'
                                ? 'مفتوح'
                                : 'Open'}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {tkt.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`p-3 rounded-xl text-sm ${
                              m.senderRole === 'admin'
                                ? 'bg-amber-50 border border-amber-200/70'
                                : 'bg-zinc-50 border border-zinc-200/70'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
                              <span className="font-semibold text-zinc-800">{m.senderName}</span>
                              <span className="font-mono">
                                {new Date(m.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-zinc-800">{m.body}</p>
                          </div>
                        ))}
                      </div>

                      {tkt.status !== 'resolved' && (
                        <div className="flex gap-2">
                          <input
                            value={replyDrafts[tkt.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                            }
                            placeholder={lang === 'ar' ? 'أضف رداً...' : 'Write a follow-up reply...'}
                            className="flex-1 h-10 px-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleReplyTicket(tkt.id)}
                            className="px-4 h-10 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
                          >
                            {lang === 'ar' ? 'إرسال' : 'Reply'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
