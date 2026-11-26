export type Language = 'en' | 'ar';

export type UserRole = 'customer' | 'admin';

export type CategoryId =
  | 'smartphones'
  | 'laptops'
  | 'audio'
  | 'gaming'
  | 'tvs'
  | 'wearables'
  | 'smarthome'
  | 'cameras';

export type ArtworkKey =
  | 'smartphone'
  | 'laptop'
  | 'headphones'
  | 'earbuds'
  | 'gaming'
  | 'tv'
  | 'smartwatch'
  | 'camera'
  | 'smarthome'
  | 'tablet';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'card' | 'instapay' | 'vodafone_cash';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  preferredLanguage: Language;
  createdAt: string;
}

export interface ProductVariant {
  nameEn: string;
  nameAr: string;
  options: string[];
}

export interface Product {
  id: string;
  sku: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  category: CategoryId;
  brand: string;
  priceEgp: number;
  previousPriceEgp?: number | null;
  stock: number;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  galleryUrls: string[];
  artworkKey: ArtworkKey;
  variants: ProductVariant[];
  specifications: Record<string, string>;
  warrantyEn: string;
  warrantyAr: string;
  featured: boolean;
  isDeal: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
  selectedVariants: Record<string, string>;
}

export interface TrackingEvent {
  status: OrderStatus;
  locationEn: string;
  locationAr: string;
  noteEn: string;
  noteAr: string;
  timestamp: string;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productNameEn: string;
  productNameAr: string;
  imageUrl: string;
  artworkKey: ArtworkKey;
  quantity: number;
  unitPriceEgp: number;
  selectedVariants: Record<string, string>;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName?: string;
  customerEmail?: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotalEgp: number;
  shippingEgp: number;
  totalEgp: number;
  shippingName: string;
  shippingPhone: string;
  shippingGovernorate: string;
  shippingCity: string;
  shippingAddress: string;
  estimatedDelivery: string;
  trackingHistory: TrackingEvent[];
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  orderNumber?: string | null;
  subject: string;
  status: 'open' | 'replied' | 'resolved';
  messages: SupportMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  governorate: string;
  city: string;
  ordersCount: number;
  totalSpentEgp: number;
  lastOrderAt: string | null;
  createdAt: string;
}

export interface AdminAnalytics {
  totalRevenueEgp: number;
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  totalCustomers: number;
  averageOrderValueEgp: number;
  lowStockProducts: number;
  openTickets: number;
  revenueByMonth: { month: string; revenueEgp: number; orders: number }[];
  salesByCategory: { category: CategoryId; revenueEgp: number; units: number }[];
  ordersByGovernorate: { governorate: string; orders: number; revenueEgp: number }[];
  topCustomers: AdminCustomerSummary[];
}

export interface PublicAppConfig {
  storeName: string;
  currency: 'EGP';
  supabaseConnected: boolean;
  freeShippingThresholdEgp: number;
  governorates: { id: string; nameEn: string; nameAr: string; shippingFeeEgp: number; etaDays: string }[];
}
