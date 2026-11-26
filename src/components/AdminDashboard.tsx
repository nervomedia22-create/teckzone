import { useEffect, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Edit3,
  ImagePlus,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminAnalytics,
  AdminCustomerSummary,
  ArtworkKey,
  CategoryId,
  Language,
  Order,
  OrderStatus,
  Product,
  SupportTicket,
  UserProfile,
} from '../types.ts';
import { CATEGORIES } from '../data/seedCatalog.ts';
import { ORDER_STATUS_META, formatEgp } from '../lib/i18n.ts';
import { api } from '../lib/api.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface AdminDashboardProps {
  user: UserProfile;
  lang: Language;
  supabaseConnected: boolean;
  onLanguageChange: (lang: Language) => void;
  onProductsChanged: () => void;
  onViewStorefront: () => void;
  onSignOut: () => void;
}

type AdminTab = 'analytics' | 'inventory' | 'orders' | 'customers' | 'support';

const ALL_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const ARTWORK_OPTIONS: ArtworkKey[] = [
  'smartphone',
  'laptop',
  'headphones',
  'earbuds',
  'gaming',
  'tv',
  'smartwatch',
  'camera',
  'smarthome',
  'tablet',
];

interface ProductFormState {
  id?: string;
  sku: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  category: CategoryId;
  brand: string;
  priceEgp: string;
  previousPriceEgp: string;
  stock: string;
  imageUrl: string;
  artworkKey: ArtworkKey;
  warrantyEn: string;
  warrantyAr: string;
  featured: boolean;
  isDeal: boolean;
  isActive: boolean;
}

function emptyProductForm(): ProductFormState {
  return {
    sku: '',
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    category: 'smartphones',
    brand: 'Samsung',
    priceEgp: '',
    previousPriceEgp: '',
    stock: '10',
    imageUrl: '',
    artworkKey: 'smartphone',
    warrantyEn: '12-Month Local Egypt Warranty',
    warrantyAr: 'ضمان محلي لمدة 12 شهراً في مصر',
    featured: false,
    isDeal: false,
    isActive: true,
  };
}

export function AdminDashboard({
  user,
  lang,
  supabaseConnected,
  onLanguageChange,
  onProductsChanged,
  onViewStorefront,
  onSignOut,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Inventory controls
  const [inventorySearch, setInventorySearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<ProductFormState | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Orders controls
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [statusNotes, setStatusNotes] = useState<Record<string, string>>({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Support controls
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [anaRes, prodRes, ordRes, custRes, tickRes] = await Promise.all([
        api.getAdminAnalytics(),
        api.getProducts(true),
        api.getAdminOrders(),
        api.getAdminCustomers(),
        api.getAdminSupportTickets(),
      ]);
      setAnalytics(anaRes.analytics);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
      setCustomers(custRes.customers);
      setTickets(tickRes.tickets);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const openEditProduct = (p: Product) => {
    setFormError('');
    setEditingProduct({
      id: p.id,
      sku: p.sku,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      descriptionEn: p.descriptionEn,
      descriptionAr: p.descriptionAr,
      category: p.category,
      brand: p.brand,
      priceEgp: String(p.priceEgp),
      previousPriceEgp: p.previousPriceEgp ? String(p.previousPriceEgp) : '',
      stock: String(p.stock),
      imageUrl: p.imageUrl || '',
      artworkKey: p.artworkKey,
      warrantyEn: p.warrantyEn,
      warrantyAr: p.warrantyAr,
      featured: p.featured,
      isDeal: p.isDeal,
      isActive: p.isActive,
    });
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setFormError('');
    setUploadingImage(true);
    try {
      const { url, storageProvider } = await api.uploadProductImage(file);
      setEditingProduct((prev) => (prev ? { ...prev, imageUrl: url } : null));
      showToast(
        storageProvider === 'supabase'
          ? 'Image uploaded to Supabase Storage.'
          : 'Image uploaded and ready to save.',
      );
    } catch (err: any) {
      setFormError(err?.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setFormError('');
    setSavingProduct(true);
    try {
      const payload = {
        sku: editingProduct.sku,
        nameEn: editingProduct.nameEn,
        nameAr: editingProduct.nameAr || editingProduct.nameEn,
        descriptionEn: editingProduct.descriptionEn,
        descriptionAr: editingProduct.descriptionAr || editingProduct.descriptionEn,
        category: editingProduct.category,
        brand: editingProduct.brand,
        priceEgp: Number(editingProduct.priceEgp),
        previousPriceEgp: editingProduct.previousPriceEgp
          ? Number(editingProduct.previousPriceEgp)
          : null,
        stock: Number(editingProduct.stock),
        imageUrl: editingProduct.imageUrl,
        artworkKey: editingProduct.artworkKey,
        warrantyEn: editingProduct.warrantyEn,
        warrantyAr: editingProduct.warrantyAr,
        featured: editingProduct.featured,
        isDeal: editingProduct.isDeal,
        isActive: editingProduct.isActive,
      };

      if (editingProduct.id) {
        const { product } = await api.updateProduct(editingProduct.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
        showToast(lang === 'ar' ? 'تم تحديث المنتج في قاعدة البيانات.' : 'Product saved and synced.');
      } else {
        const { product } = await api.createProduct(payload);
        setProducts((prev) => [product, ...prev]);
        showToast(lang === 'ar' ? 'تمت إضافة المنتج الجديد.' : 'New product published.');
      }
      setEditingProduct(null);
      onProductsChanged();
      api.getAdminAnalytics().then((r) => setAnalytics(r.analytics));
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    await api.deleteProduct(productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    onProductsChanged();
    showToast(lang === 'ar' ? 'تم حذف المنتج.' : 'Product deleted.');
  };

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const { order } = await api.updateOrderStatus(orderId, nextStatus, statusNotes[orderId]);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
      setStatusNotes((prev) => ({ ...prev, [orderId]: '' }));
      showToast(
        lang === 'ar'
          ? `تم تحديث حالة الطلب ${order.orderNumber} لحظياً.`
          : `Order ${order.orderNumber} updated and pushed live.`,
      );
      api.getAdminAnalytics().then((r) => setAnalytics(r.analytics));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAdminReply = async (ticketId: string) => {
    const body = (replyDrafts[ticketId] || '').trim();
    if (!body) return;
    const { ticket } = await api.replyAsAdmin(ticketId, body);
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? ticket : t)));
    setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
    showToast(lang === 'ar' ? 'تم إرسال الرد للعميل.' : 'Reply sent to customer.');
  };

  const handleResolveTicket = async (ticketId: string) => {
    const { ticket } = await api.updateTicketStatus(ticketId, 'resolved');
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? ticket : t)));
  };

  const filteredProducts = products.filter((p) => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameEn.toLowerCase().includes(q) ||
      p.nameAr.includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q)
    );
  });

  const filteredOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);

  const navItems: { id: AdminTab; labelEn: string; labelAr: string; icon: any }[] = [
    { id: 'analytics', labelEn: 'Analytics & Insights', labelAr: 'التحليلات والإحصائيات', icon: BarChart3 },
    { id: 'inventory', labelEn: 'Products & Pricing', labelAr: 'المنتجات والأسعار', icon: Package },
    { id: 'orders', labelEn: 'Orders & Dispatch', labelAr: 'الطلبات والشحن', icon: ShoppingBag },
    { id: 'customers', labelEn: 'Customers Analysis', labelAr: 'تحليل العملاء', icon: Users },
    { id: 'support', labelEn: 'Support Desk', labelAr: 'رسائل الدعم', icon: LifeBuoy },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-zinc-950 text-zinc-100 border-e border-zinc-800">
        <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-800">
          <span className="text-lg font-bold tracking-tight whitespace-nowrap">
            TECH<span className="text-amber-400">ZONE</span>
          </span>
          <span className="text-[11px] font-mono text-zinc-400">ADMIN</span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800 space-y-2">
          <div className="px-2 py-1.5 text-xs text-zinc-400 flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              {supabaseConnected ? 'Supabase Live Sync' : 'Local Preview Store'}
            </span>
          </div>
          <button
            type="button"
            onClick={onViewStorefront}
            className="w-full min-h-[40px] px-3 rounded-lg border border-zinc-800 text-xs font-semibold text-zinc-200 hover:bg-zinc-900 flex items-center justify-center gap-2"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'معاينة المتجر' : 'View Storefront'}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[40px] px-3 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-zinc-950/60">
          <div className="w-64 bg-zinc-950 text-white h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <span className="text-lg font-bold">
                TECH<span className="text-amber-400">ZONE</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full min-h-[44px] px-3 rounded-lg text-sm font-medium flex items-center gap-3 ${
                      tab === item.id ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                  </button>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-zinc-800 space-y-2">
              <button
                type="button"
                onClick={onViewStorefront}
                className="w-full min-h-[40px] rounded-lg border border-zinc-800 text-xs font-semibold text-zinc-200"
              >
                {lang === 'ar' ? 'معاينة المتجر' : 'View Storefront'}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[40px] rounded-lg text-xs font-semibold text-zinc-400"
              >
                {lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-zinc-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-10 h-10 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-zinc-500 truncate">
              <span className="font-semibold text-zinc-900">TECHZONE Admin</span>
              <span className="mx-2">/</span>
              <span>
                {lang === 'ar'
                  ? navItems.find((n) => n.id === tab)?.labelAr
                  : navItems.find((n) => n.id === tab)?.labelEn}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onLanguageChange(lang === 'en' ? 'ar' : 'en')}
              className="min-h-[36px] px-3 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
            >
              {lang === 'en' ? 'العربية' : 'English'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('inventory');
                setEditingProduct(emptyProductForm());
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'ar' ? 'منتج جديد' : 'Add Product'}</span>
            </button>
          </div>
        </header>

        {toast && (
          <div className="bg-zinc-900 text-white px-6 py-2.5 text-xs font-medium flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} className="text-zinc-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          {loading && !analytics ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-sm text-zinc-500">
              {lang === 'ar' ? 'جاري تحميل لوحة الإدارة...' : 'Loading admin dashboard...'}
            </div>
          ) : (
            <>
              {/* TAB 1: ANALYTICS */}
              {tab === 'analytics' && analytics && (
                <div className="space-y-6">
                  {!supabaseConnected && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {lang === 'ar'
                          ? 'تعمل حالياً بقاعدة بيانات المعاينة المحلية. لربط مشروع Supabase الخاص بك، أضف SUPABASE_URL و SUPABASE_ANON_KEY و SUPABASE_SERVICE_ROLE_KEY في إعدادات الأسرار وشغّل ملف supabase/schema.sql.'
                          : 'Running in local preview store. To sync directly to your Supabase project, add SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in Settings → Secrets and execute supabase/schema.sql in Supabase SQL Editor.'}
                      </span>
                    </div>
                  )}

                  {/* KPI Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                      <div className="text-xs font-medium text-zinc-500">
                        {lang === 'ar' ? 'إجمالي الإيرادات (ج.م)' : 'Total Revenue (EGP)'}
                      </div>
                      <div className="font-mono text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">
                        {formatEgp(analytics.totalRevenueEgp, lang)}
                      </div>
                      <div className="text-xs text-zinc-500 mt-1 tabular-nums">
                        {analytics.deliveredOrders} {lang === 'ar' ? 'طلب مكتمل' : 'delivered'} ·{' '}
                        {analytics.activeOrders} {lang === 'ar' ? 'قيد التنفيذ' : 'active'}
                      </div>
                    </div>

                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                      <div className="text-xs font-medium text-zinc-500">
                        {lang === 'ar' ? 'إجمالي الطلبات' : 'Total Orders'}
                      </div>
                      <div className="font-mono text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">
                        {analytics.totalOrders}
                      </div>
                      <div className="text-xs text-zinc-500 mt-1 tabular-nums">
                        {lang === 'ar' ? 'متوسط الطلب:' : 'Avg order:'}{' '}
                        {formatEgp(analytics.averageOrderValueEgp, lang)}
                      </div>
                    </div>

                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                      <div className="text-xs font-medium text-zinc-500">
                        {lang === 'ar' ? 'العملاء المسجلون' : 'Registered Customers'}
                      </div>
                      <div className="font-mono text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">
                        {analytics.totalCustomers}
                      </div>
                      <div className="text-xs text-zinc-500 mt-1">
                        {analytics.ordersByGovernorate.length}{' '}
                        {lang === 'ar' ? 'محافظات نشطة في مصر' : 'active Egypt governorates'}
                      </div>
                    </div>

                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                      <div className="text-xs font-medium text-zinc-500">
                        {lang === 'ar' ? 'تنبيهات المخزون والدعم' : 'Inventory & Support Alerts'}
                      </div>
                      <div className="font-mono text-2xl font-bold text-zinc-900 mt-1.5 tabular-nums">
                        {analytics.lowStockProducts}{' '}
                        <span className="text-sm font-normal text-zinc-500">
                          {lang === 'ar' ? 'مخزون منخفض' : 'low stock'}
                        </span>
                      </div>
                      <div className="text-xs text-amber-700 font-medium mt-1 tabular-nums">
                        {analytics.openTickets} {lang === 'ar' ? 'تذكرة دعم مفتوحة' : 'open support tickets'}
                      </div>
                    </div>
                  </div>

                  {/* Charts Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h2 className="text-base font-bold text-zinc-900">
                            {lang === 'ar' ? 'الإيرادات الشهرية (جنيه مصري)' : 'Monthly Revenue Trend (EGP)'}
                          </h2>
                          <p className="text-xs text-zinc-500">
                            {lang === 'ar' ? 'آخر 6 أشهر عبر جميع المحافظات' : 'Last 6 months across Egypt'}
                          </p>
                        </div>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analytics.revenueByMonth}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#52525B' }} />
                            <YAxis
                              tick={{ fontSize: 11, fill: '#52525B' }}
                              tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                            />
                            <Tooltip
                              formatter={(value: any) => [formatEgp(Number(value), lang), 'Revenue']}
                              contentStyle={{
                                borderRadius: '10px',
                                border: '1px solid #E4E4E7',
                                fontSize: '12px',
                              }}
                            />
                            <Bar dataKey="revenueEgp" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
                      <h2 className="text-base font-bold text-zinc-900">
                        {lang === 'ar' ? 'الطلب حسب المحافظة' : 'Demand by Egypt Governorate'}
                      </h2>
                      <div className="divide-y divide-zinc-100">
                        {analytics.ordersByGovernorate.map((g) => (
                          <div key={g.governorate} className="py-2.5 flex items-center justify-between text-sm">
                            <div>
                              <div className="font-semibold text-zinc-900">{g.governorate}</div>
                              <div className="text-xs text-zinc-500 tabular-nums">
                                {g.orders} {lang === 'ar' ? 'طلب' : 'orders'}
                              </div>
                            </div>
                            <div className="font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                              {formatEgp(g.revenueEgp, lang)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Top Customers Table */}
                  <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
                      <h2 className="text-base font-bold text-zinc-900">
                        {lang === 'ar' ? 'أفضل العملاء إنفاقاً' : 'Top Customers by Lifetime Value'}
                      </h2>
                      <span className="text-xs text-zinc-500">{user.email}</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-zinc-50 text-xs text-zinc-500 border-b border-zinc-200">
                          <tr>
                            <th className="text-start font-semibold px-5 py-3">
                              {lang === 'ar' ? 'العميل' : 'Customer'}
                            </th>
                            <th className="text-start font-semibold px-5 py-3">
                              {lang === 'ar' ? 'المحافظة' : 'Governorate'}
                            </th>
                            <th className="text-end font-semibold px-5 py-3">
                              {lang === 'ar' ? 'الطلبات' : 'Orders'}
                            </th>
                            <th className="text-end font-semibold px-5 py-3">
                              {lang === 'ar' ? 'إجمالي الإنفاق' : 'Total Spent'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {analytics.topCustomers.map((c) => (
                            <tr key={c.id} className="hover:bg-zinc-50">
                              <td className="px-5 py-3">
                                <div className="font-semibold text-zinc-900">{c.fullName}</div>
                                <div className="text-xs text-zinc-500">{c.email}</div>
                              </td>
                              <td className="px-5 py-3 text-zinc-600">{c.governorate}</td>
                              <td className="px-5 py-3 text-end font-mono tabular-nums">
                                {c.ordersCount}
                              </td>
                              <td className="px-5 py-3 text-end font-mono font-semibold text-zinc-900 tabular-nums">
                                {formatEgp(c.totalSpentEgp, lang)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: INVENTORY & IMAGE UPLOAD MANAGER */}
              {tab === 'inventory' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[240px] max-w-md">
                      <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={inventorySearch}
                        onChange={(e) => setInventorySearch(e.target.value)}
                        placeholder={
                          lang === 'ar'
                            ? 'ابحث بالاسم، الماركة أو SKU...'
                            : 'Search inventory by name, brand, or SKU...'
                        }
                        className="w-full h-11 ps-10 pe-4 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(emptyProductForm())}
                      className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'إضافة منتج جديد' : 'New Product'}</span>
                    </button>
                  </div>

                  <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-zinc-50 text-xs text-zinc-500 border-b border-zinc-200">
                          <tr>
                            <th className="text-start font-semibold px-4 py-3">
                              {lang === 'ar' ? 'المنتج' : 'Product'}
                            </th>
                            <th className="text-start font-semibold px-4 py-3">
                              {lang === 'ar' ? 'القسم' : 'Category'}
                            </th>
                            <th className="text-end font-semibold px-4 py-3">
                              {lang === 'ar' ? 'السعر (ج.م)' : 'Price (EGP)'}
                            </th>
                            <th className="text-end font-semibold px-4 py-3">
                              {lang === 'ar' ? 'المخزون' : 'Stock'}
                            </th>
                            <th className="text-end font-semibold px-4 py-3">
                              {lang === 'ar' ? 'إجراءات' : 'Actions'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {filteredProducts.map((p) => (
                            <tr key={p.id} className="hover:bg-zinc-50">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-14 h-11 rounded-lg overflow-hidden border border-zinc-200 shrink-0">
                                    <ProductVisual
                                      imageUrl={p.imageUrl}
                                      artworkKey={p.artworkKey}
                                      alt={p.nameEn}
                                      className="w-full h-full"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-zinc-900 truncate max-w-[260px]">
                                      {lang === 'ar' ? p.nameAr : p.nameEn}
                                    </div>
                                    <div className="text-xs text-zinc-500 font-mono">
                                      {p.brand} · {p.sku}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-zinc-600 capitalize">
                                {p.category}
                              </td>
                              <td className="px-4 py-3 text-end font-mono tabular-nums">
                                <div className="font-semibold text-zinc-900">
                                  {formatEgp(p.priceEgp, lang)}
                                </div>
                                {p.previousPriceEgp && p.previousPriceEgp > p.priceEgp && (
                                  <div className="text-[11px] text-zinc-400 line-through">
                                    {formatEgp(p.previousPriceEgp, lang)}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-end font-mono tabular-nums">
                                <span
                                  className={`font-semibold ${
                                    p.stock <= 0
                                      ? 'text-red-600'
                                      : p.stock <= 5
                                        ? 'text-amber-700'
                                        : 'text-emerald-700'
                                  }`}
                                >
                                  {p.stock}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-end">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditProduct(p)}
                                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-xs font-semibold text-zinc-700 inline-flex items-center gap-1"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p.id)}
                                    aria-label="Delete product"
                                    className="p-1.5 rounded-lg border border-zinc-200 text-zinc-400 hover:text-red-600 hover:border-red-200"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ORDERS & LIVE DISPATCH */}
              {tab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-zinc-200 rounded-xl w-fit">
                    <button
                      type="button"
                      onClick={() => setOrderFilter('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        orderFilter === 'all' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {lang === 'ar' ? 'الكل' : 'All'} ({orders.length})
                    </button>
                    {ALL_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderFilter(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                          orderFilter === st
                            ? 'bg-zinc-900 text-white'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {lang === 'ar' ? ORDER_STATUS_META[st].ar : ORDER_STATUS_META[st].en}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4">
                    {filteredOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-zinc-100">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono text-base font-bold text-zinc-900">
                                {ord.orderNumber}
                              </span>
                              <span className="text-xs font-semibold text-amber-700">
                                {lang === 'ar'
                                  ? ORDER_STATUS_META[ord.status].ar
                                  : ORDER_STATUS_META[ord.status].en}
                              </span>
                            </div>
                            <div className="text-xs text-zinc-500 mt-1">
                              {ord.shippingName} ({ord.shippingPhone}) · {ord.shippingAddress},{' '}
                              {ord.shippingCity}, {ord.shippingGovernorate}
                            </div>
                          </div>
                          <div className="text-end">
                            <div className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                              {formatEgp(ord.totalEgp, lang)}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {new Date(ord.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="text-xs text-zinc-600 space-y-1">
                          {ord.items.map((it) => (
                            <div key={it.id} className="flex justify-between">
                              <span>
                                {it.quantity}× {lang === 'ar' ? it.productNameAr : it.productNameEn}
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatEgp(it.unitPriceEgp * it.quantity, lang)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Dispatch status updater */}
                        <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center gap-2.5">
                          <input
                            value={statusNotes[ord.id] || ''}
                            onChange={(e) =>
                              setStatusNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))
                            }
                            placeholder={
                              lang === 'ar'
                                ? 'ملاحظة للمندوب أو العميل (اختياري)...'
                                : 'Optional courier / hub update note...'
                            }
                            className="flex-1 min-w-[200px] h-10 px-3 rounded-lg border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                          <select
                            disabled={updatingOrderId === ord.id}
                            value={ord.status}
                            onChange={(e) =>
                              handleOrderStatusChange(ord.id, e.target.value as OrderStatus)
                            }
                            className="h-10 px-3 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {lang === 'ar' ? ORDER_STATUS_META[st].ar : ORDER_STATUS_META[st].en}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: CUSTOMERS DIRECTORY */}
              {tab === 'customers' && (
                <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-zinc-200">
                    <h2 className="text-base font-bold text-zinc-900">
                      {lang === 'ar' ? 'قاعدة بيانات وتحليل العملاء' : 'All Customers Directory & Spend'}
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-zinc-50 text-xs text-zinc-500 border-b border-zinc-200">
                        <tr>
                          <th className="text-start font-semibold px-5 py-3">
                            {lang === 'ar' ? 'العميل' : 'Customer'}
                          </th>
                          <th className="text-start font-semibold px-5 py-3">
                            {lang === 'ar' ? 'الهاتف' : 'Phone'}
                          </th>
                          <th className="text-start font-semibold px-5 py-3">
                            {lang === 'ar' ? 'المحافظة' : 'Location'}
                          </th>
                          <th className="text-end font-semibold px-5 py-3">
                            {lang === 'ar' ? 'الطلبات' : 'Orders'}
                          </th>
                          <th className="text-end font-semibold px-5 py-3">
                            {lang === 'ar' ? 'إجمالي المشتريات' : 'Lifetime Value'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {customers.map((c) => (
                          <tr key={c.id} className="hover:bg-zinc-50">
                            <td className="px-5 py-3">
                              <div className="font-semibold text-zinc-900">{c.fullName}</div>
                              <div className="text-xs text-zinc-500">{c.email}</div>
                            </td>
                            <td className="px-5 py-3 font-mono text-xs text-zinc-600">
                              {c.phone || '—'}
                            </td>
                            <td className="px-5 py-3 text-xs text-zinc-600">
                              {c.governorate}
                              {c.city ? ` · ${c.city}` : ''}
                            </td>
                            <td className="px-5 py-3 text-end font-mono tabular-nums">
                              {c.ordersCount}
                            </td>
                            <td className="px-5 py-3 text-end font-mono font-semibold text-zinc-900 tabular-nums">
                              {formatEgp(c.totalSpentEgp, lang)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: SUPPORT INBOX */}
              {tab === 'support' && (
                <div className="space-y-4">
                  {tickets.length === 0 ? (
                    <div className="bg-white border border-zinc-200 rounded-xl p-8 text-sm text-zinc-500">
                      {lang === 'ar' ? 'لا توجد تذاكر دعم حالياً.' : 'No customer support tickets yet.'}
                    </div>
                  ) : (
                    tickets.map((tkt) => (
                      <div
                        key={tkt.id}
                        className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-zinc-100">
                          <div>
                            <h3 className="text-sm font-bold text-zinc-900">{tkt.subject}</h3>
                            <div className="text-xs text-zinc-500">
                              {tkt.customerName} ({tkt.customerEmail})
                              {tkt.orderNumber ? ` · ${tkt.orderNumber}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold capitalize text-zinc-600">
                              {tkt.status}
                            </span>
                            {tkt.status !== 'resolved' && (
                              <button
                                type="button"
                                onClick={() => handleResolveTicket(tkt.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'إغلاق كمحلول' : 'Mark Resolved'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {tkt.messages.map((m) => (
                            <div
                              key={m.id}
                              className={`p-3 rounded-lg text-xs ${
                                m.senderRole === 'admin'
                                  ? 'bg-amber-50 border border-amber-200/70'
                                  : 'bg-zinc-50 border border-zinc-200/70'
                              }`}
                            >
                              <div className="font-semibold text-zinc-800 mb-0.5">
                                {m.senderName}
                              </div>
                              <div className="text-zinc-700">{m.body}</div>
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
                              placeholder={
                                lang === 'ar' ? 'اكتب رد الإدارة للعميل...' : 'Reply as TECHZONE Support...'
                              }
                              className="flex-1 h-10 px-3 rounded-lg border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdminReply(tkt.id)}
                              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'إرسال' : 'Send'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* ADD / EDIT PRODUCT MODAL WITH LOCAL STORAGE IMAGE UPLOAD */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-base font-bold text-zinc-900">
                {editingProduct.id
                  ? lang === 'ar'
                    ? 'تعديل المنتج والسعر والصورة'
                    : 'Edit Product, Pricing & Image'
                  : lang === 'ar'
                    ? 'إضافة منتج جديد للكتالوج'
                    : 'Add New Product to Catalog'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-5">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              {/* Image Preview + Choose from Device Storage */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-zinc-200 bg-white">
                  <ProductVisual
                    imageUrl={editingProduct.imageUrl}
                    artworkKey={editingProduct.artworkKey}
                    alt={editingProduct.nameEn || 'Preview'}
                    className="w-full h-full"
                  />
                </div>
                <div className="sm:col-span-7 space-y-2.5">
                  <div className="text-xs font-bold text-zinc-900">
                    {lang === 'ar' ? 'صورة المنتج (رفع من جهازك)' : 'Product Photo (Upload from Storage)'}
                  </div>
                  <p className="text-xs text-zinc-500">
                    {lang === 'ar'
                      ? 'اختر صورة JPEG أو PNG أو WebP من جهازك لرفعها وتحديثها فوراً في Supabase.'
                      : 'Choose a JPEG, PNG, or WebP photo from your device to upload to Supabase Storage and sync live.'}
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleImageFileSelect}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <ImagePlus className="w-4 h-4 text-amber-400" />
                      <span>
                        {uploadingImage
                          ? lang === 'ar'
                            ? 'جاري الرفع...'
                            : 'Uploading...'
                          : lang === 'ar'
                            ? 'اختر صورة من الجهاز'
                            : 'Choose Image from Storage'}
                      </span>
                    </button>
                    {editingProduct.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct((prev) => (prev ? { ...prev, imageUrl: '' } : null))
                        }
                        className="px-3 min-h-[38px] rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-600 hover:text-red-600"
                      >
                        {lang === 'ar' ? 'إزالة الصورة' : 'Clear Photo'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Product Name (English)
                  </label>
                  <input
                    required
                    value={editingProduct.nameEn}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, nameEn: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    اسم المنتج (بالعربية)
                  </label>
                  <input
                    value={editingProduct.nameAr}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, nameAr: e.target.value })
                    }
                    dir="rtl"
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as CategoryId,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Brand</label>
                  <input
                    required
                    value={editingProduct.brand}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU</label>
                  <input
                    value={editingProduct.sku}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                    placeholder="Auto-generated"
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Current Price (EGP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.priceEgp}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, priceEgp: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Previous Price (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingProduct.previousPriceEgp}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, previousPriceEgp: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Inventory Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Description (English)
                  </label>
                  <textarea
                    rows={2}
                    value={editingProduct.descriptionEn}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, descriptionEn: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg border border-zinc-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    الوصف (بالعربية)
                  </label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={editingProduct.descriptionAr}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, descriptionAr: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium text-zinc-700">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.featured}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, featured: e.target.checked })
                    }
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProduct.isDeal}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isDeal: e.target.checked })
                    }
                  />
                  <span>Highlight in Deals</span>
                </label>
                <div className="flex items-center gap-2">
                  <span>Fallback Artwork:</span>
                  <select
                    value={editingProduct.artworkKey}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        artworkKey: e.target.value as ArtworkKey,
                      })
                    }
                    className="h-8 px-2 rounded border border-zinc-200 bg-white text-xs"
                  >
                    {ARTWORK_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="min-h-[42px] px-4 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || uploadingImage}
                  className="min-h-[42px] px-5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold disabled:opacity-50"
                >
                  {savingProduct
                    ? lang === 'ar'
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'حفظ التغييرات'
                      : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
