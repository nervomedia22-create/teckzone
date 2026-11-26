import crypto from 'crypto';
import EventEmitter from 'events';
import fs from 'fs';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD_EGP,
  SEED_PRODUCTS,
} from '../src/data/seedCatalog.ts';
import type {
  AdminAnalytics,
  AdminCustomerSummary,
  ArtworkKey,
  CategoryId,
  Language,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  SupportMessage,
  SupportTicket,
  TrackingEvent,
  UserProfile,
} from '../src/types.ts';
import { hashPassword, timingSafeSecretMatch, verifyPassword } from './auth.ts';

export const storeEvents = new EventEmitter();
storeEvents.setMaxListeners(100);

interface StoredProfile extends UserProfile {
  passwordHash: string;
}

interface LocalDatabase {
  profiles: StoredProfile[];
  products: Product[];
  orders: Order[];
  wishlists: Record<string, string[]>;
  supportTickets: SupportTicket[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'techzone-store.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'admin@techzone.com').trim().toLowerCase();
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function createSupabaseAdminClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  } catch {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function buildSeedLocalDatabase(): LocalDatabase {
  const now = new Date().toISOString();
  const products: Product[] = SEED_PRODUCTS.map((p, idx) => ({
    ...p,
    createdAt: daysAgoIso(30 - idx),
    updatedAt: now,
  }));

  const customer1Id = '22222222-2222-4222-8222-222222222001';
  const customer2Id = '22222222-2222-4222-8222-222222222002';
  const customer3Id = '22222222-2222-4222-8222-222222222003';

  const profiles: StoredProfile[] = [
    {
      id: customer1Id,
      email: 'omar.hassan@example.eg',
      passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
      role: 'customer',
      fullName: 'Omar Hassan',
      phone: '+20 100 412 8890',
      governorate: 'Cairo',
      city: 'Maadi',
      address: '14 Street 9, Degla, Maadi',
      preferredLanguage: 'en',
      createdAt: daysAgoIso(45),
    },
    {
      id: customer2Id,
      email: 'salma.elmasry@example.eg',
      passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
      role: 'customer',
      fullName: 'Salma El-Masry',
      phone: '+20 111 785 2241',
      governorate: 'Alexandria',
      city: 'Smouha',
      address: '28 Fawzy Moaaz St, Smouha',
      preferredLanguage: 'ar',
      createdAt: daysAgoIso(28),
    },
    {
      id: customer3Id,
      email: 'karim.nabil@example.eg',
      passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
      role: 'customer',
      fullName: 'Karim Nabil',
      phone: '+20 122 509 3314',
      governorate: 'New Cairo',
      city: '5th Settlement',
      address: 'Villa 42, District 3, 5th Settlement',
      preferredLanguage: 'en',
      createdAt: daysAgoIso(14),
    },
  ];

  const orders: Order[] = [
    {
      id: '33333333-3333-4333-8333-333333333001',
      orderNumber: 'TZ-2026-1041',
      userId: customer1Id,
      customerName: 'Omar Hassan',
      customerEmail: 'omar.hassan@example.eg',
      status: 'delivered',
      paymentMethod: 'instapay',
      subtotalEgp: 62999,
      shippingEgp: 0,
      totalEgp: 62999,
      shippingName: 'Omar Hassan',
      shippingPhone: '+20 100 412 8890',
      shippingGovernorate: 'Cairo',
      shippingCity: 'Maadi',
      shippingAddress: '14 Street 9, Degla, Maadi',
      estimatedDelivery: 'Delivered',
      trackingHistory: [
        {
          status: 'pending',
          locationEn: 'TECHZONE Online Store',
          locationAr: 'متجر تيك زون الإلكتروني',
          noteEn: 'Order received via InstaPay.',
          noteAr: 'تم استلام الطلب عبر إنستا باي.',
          timestamp: daysAgoIso(12),
        },
        {
          status: 'confirmed',
          locationEn: 'Cairo Fulfillment Center',
          locationAr: 'مركز تجهيز القاهرة',
          noteEn: 'Payment verified and device serial assigned.',
          noteAr: 'تم تأكيد الدفع وتخصيص الرقم التسلسلي للجهاز.',
          timestamp: daysAgoIso(11),
        },
        {
          status: 'delivered',
          locationEn: 'Maadi, Cairo',
          locationAr: 'المعادي، القاهرة',
          noteEn: 'Handed to recipient with local warranty seal.',
          noteAr: 'تم التسليم للعميل بختم الضمان المحلي.',
          timestamp: daysAgoIso(10),
        },
      ],
      items: [
        {
          id: '44444444-4444-4444-8444-444444444001',
          productId: products[0].id,
          productNameEn: products[0].nameEn,
          productNameAr: products[0].nameAr,
          imageUrl: products[0].imageUrl,
          artworkKey: products[0].artworkKey,
          quantity: 1,
          unitPriceEgp: 62999,
          selectedVariants: { Finish: 'Titanium Gray', Storage: '512GB' },
        },
      ],
      createdAt: daysAgoIso(12),
      updatedAt: daysAgoIso(10),
    },
    {
      id: '33333333-3333-4333-8333-333333333002',
      orderNumber: 'TZ-2026-1042',
      userId: customer2Id,
      customerName: 'Salma El-Masry',
      customerEmail: 'salma.elmasry@example.eg',
      status: 'out_for_delivery',
      paymentMethod: 'cod',
      subtotalEgp: 114900,
      shippingEgp: 0,
      totalEgp: 114900,
      shippingName: 'Salma El-Masry',
      shippingPhone: '+20 111 785 2241',
      shippingGovernorate: 'Alexandria',
      shippingCity: 'Smouha',
      shippingAddress: '28 Fawzy Moaaz St, Smouha',
      estimatedDelivery: 'Today before 8:00 PM',
      trackingHistory: [
        {
          status: 'pending',
          locationEn: 'TECHZONE Online Store',
          locationAr: 'متجر تيك زون الإلكتروني',
          noteEn: 'Order placed with Cash on Delivery.',
          noteAr: 'تم تسجيل الطلب بخيار الدفع عند الاستلام.',
          timestamp: daysAgoIso(3),
        },
        {
          status: 'confirmed',
          locationEn: 'Cairo Fulfillment Center',
          locationAr: 'مركز تجهيز القاهرة',
          noteEn: 'Confirmed by dispatch team.',
          noteAr: 'تم تأكيد الطلب من فريق التجهيز.',
          timestamp: daysAgoIso(2),
        },
        {
          status: 'packed',
          locationEn: 'Cairo Fulfillment Center',
          locationAr: 'مركز تجهيز القاهرة',
          noteEn: 'Tamper-evident box sealed.',
          noteAr: 'تم التغليف المحكم بختم الأمان.',
          timestamp: daysAgoIso(2),
        },
        {
          status: 'in_transit',
          locationEn: 'Alexandria Desert Rd Hub',
          locationAr: 'محطة طريق الإسكندرية الصحراوي',
          noteEn: 'Arrived at Alexandria regional sorting hub.',
          noteAr: 'وصلت الشحنة إلى مركز فرز الإسكندرية.',
          timestamp: daysAgoIso(1),
        },
        {
          status: 'out_for_delivery',
          locationEn: 'Smouha, Alexandria',
          locationAr: 'سموحة، الإسكندرية',
          noteEn: 'Courier Mahmoud #19 is on the way.',
          noteAr: 'المندوب محمود #19 في طريقه إليك.',
          timestamp: now,
        },
      ],
      items: [
        {
          id: '44444444-4444-4444-8444-444444444002',
          productId: products[2].id,
          productNameEn: products[2].nameEn,
          productNameAr: products[2].nameAr,
          imageUrl: products[2].imageUrl,
          artworkKey: products[2].artworkKey,
          quantity: 1,
          unitPriceEgp: 114900,
          selectedVariants: { Finish: 'Space Black', Memory: '24GB / 1TB' },
        },
      ],
      createdAt: daysAgoIso(3),
      updatedAt: now,
    },
    {
      id: '33333333-3333-4333-8333-333333333003',
      orderNumber: 'TZ-2026-1043',
      userId: customer3Id,
      customerName: 'Karim Nabil',
      customerEmail: 'karim.nabil@example.eg',
      status: 'in_transit',
      paymentMethod: 'card',
      subtotalEgp: 46399,
      shippingEgp: 0,
      totalEgp: 46399,
      shippingName: 'Karim Nabil',
      shippingPhone: '+20 122 509 3314',
      shippingGovernorate: 'New Cairo',
      shippingCity: '5th Settlement',
      shippingAddress: 'Villa 42, District 3, 5th Settlement',
      estimatedDelivery: 'Tomorrow 2:00 PM - 6:00 PM',
      trackingHistory: [
        {
          status: 'pending',
          locationEn: 'TECHZONE Online Store',
          locationAr: 'متجر تيك زون الإلكتروني',
          noteEn: 'Demo card checkout recorded.',
          noteAr: 'تم تسجيل الطلب بالبطاقة البنكية.',
          timestamp: daysAgoIso(2),
        },
        {
          status: 'packed',
          locationEn: 'Cairo Fulfillment Center',
          locationAr: 'مركز تجهيز القاهرة',
          noteEn: 'Packed and ready for courier pickup.',
          noteAr: 'تم التجهيز وجاهز للاستلام من شركة الشحن.',
          timestamp: daysAgoIso(1),
        },
        {
          status: 'in_transit',
          locationEn: 'New Cairo Distribution Hub',
          locationAr: 'مركز توزيع القاهرة الجديدة',
          noteEn: 'Transferred to East Cairo dispatch van.',
          noteAr: 'تم التحويل إلى سيارة توزيع شرق القاهرة.',
          timestamp: now,
        },
      ],
      items: [
        {
          id: '44444444-4444-4444-8444-444444444003',
          productId: products[6].id,
          productNameEn: products[6].nameEn,
          productNameAr: products[6].nameAr,
          imageUrl: products[6].imageUrl,
          artworkKey: products[6].artworkKey,
          quantity: 1,
          unitPriceEgp: 28900,
          selectedVariants: { Bundle: '1 Controller' },
        },
        {
          id: '44444444-4444-4444-8444-444444444004',
          productId: products[4].id,
          productNameEn: products[4].nameEn,
          productNameAr: products[4].nameAr,
          imageUrl: products[4].imageUrl,
          artworkKey: products[4].artworkKey,
          quantity: 1,
          unitPriceEgp: 17499,
          selectedVariants: { Color: 'Midnight Black' },
        },
      ],
      createdAt: daysAgoIso(2),
      updatedAt: now,
    },
    {
      id: '33333333-3333-4333-8333-333333333004',
      orderNumber: 'TZ-2026-1044',
      userId: customer1Id,
      customerName: 'Omar Hassan',
      customerEmail: 'omar.hassan@example.eg',
      status: 'confirmed',
      paymentMethod: 'vodafone_cash',
      subtotalEgp: 13450,
      shippingEgp: 0,
      totalEgp: 13450,
      shippingName: 'Omar Hassan',
      shippingPhone: '+20 100 412 8890',
      shippingGovernorate: 'Cairo',
      shippingCity: 'Maadi',
      shippingAddress: '14 Street 9, Degla, Maadi',
      estimatedDelivery: 'Within 1-2 business days',
      trackingHistory: [
        {
          status: 'pending',
          locationEn: 'TECHZONE Online Store',
          locationAr: 'متجر تيك زون الإلكتروني',
          noteEn: 'Order placed via Vodafone Cash.',
          noteAr: 'تم تسجيل الطلب عبر فودافون كاش.',
          timestamp: daysAgoIso(1),
        },
        {
          status: 'confirmed',
          locationEn: 'Cairo Fulfillment Center',
          locationAr: 'مركز تجهيز القاهرة',
          noteEn: 'Order verified and queued for packing.',
          noteAr: 'تم تأكيد الطلب وجاري التجهيز للتغليف.',
          timestamp: now,
        },
      ],
      items: [
        {
          id: '44444444-4444-4444-8444-444444444005',
          productId: products[10].id,
          productNameEn: products[10].nameEn,
          productNameAr: products[10].nameAr,
          imageUrl: products[10].imageUrl,
          artworkKey: products[10].artworkKey,
          quantity: 1,
          unitPriceEgp: 13450,
          selectedVariants: { 'Pack Size': '2-Pack (Up to 500 m²)' },
        },
      ],
      createdAt: daysAgoIso(1),
      updatedAt: now,
    },
  ];

  const supportTickets: SupportTicket[] = [
    {
      id: '55555555-5555-4555-8555-555555555001',
      userId: customer2Id,
      customerName: 'Salma El-Masry',
      customerEmail: 'salma.elmasry@example.eg',
      orderNumber: 'TZ-2026-1042',
      subject: 'Delivery window request for MacBook Pro',
      status: 'open',
      messages: [
        {
          id: crypto.randomUUID(),
          senderRole: 'customer',
          senderName: 'Salma El-Masry',
          body: 'Hello team, could the courier call 30 minutes before arriving in Smouha today?',
          createdAt: daysAgoIso(1),
        },
      ],
      createdAt: daysAgoIso(1),
      updatedAt: daysAgoIso(1),
    },
    {
      id: '55555555-5555-4555-8555-555555555002',
      userId: customer1Id,
      customerName: 'Omar Hassan',
      customerEmail: 'omar.hassan@example.eg',
      orderNumber: 'TZ-2026-1041',
      subject: 'Invoice copy for corporate warranty registration',
      status: 'replied',
      messages: [
        {
          id: crypto.randomUUID(),
          senderRole: 'customer',
          senderName: 'Omar Hassan',
          body: 'Can I confirm my Galaxy S25 Ultra warranty starts from delivery date?',
          createdAt: daysAgoIso(8),
        },
        {
          id: crypto.randomUUID(),
          senderRole: 'admin',
          senderName: 'TECHZONE Support',
          body: 'Yes Omar! Your 12-month official Egypt warranty started on your delivery date and is linked to Order TZ-2026-1041.',
          createdAt: daysAgoIso(8),
        },
      ],
      createdAt: daysAgoIso(8),
      updatedAt: daysAgoIso(8),
    },
  ];

  return {
    profiles,
    products,
    orders,
    wishlists: {
      [customer1Id]: [products[1].id, products[4].id],
    },
    supportTickets,
  };
}

function toPublicProfile(p: StoredProfile): UserProfile {
  const { passwordHash: _ignored, ...rest } = p;
  return rest;
}

function mapSupabaseProduct(row: any): Product {
  return {
    id: row.id,
    sku: row.sku,
    nameEn: row.name_en,
    nameAr: row.name_ar,
    descriptionEn: row.description_en || '',
    descriptionAr: row.description_ar || '',
    category: row.category as CategoryId,
    brand: row.brand,
    priceEgp: Number(row.price_egp),
    previousPriceEgp: row.previous_price_egp !== null && row.previous_price_egp !== undefined ? Number(row.previous_price_egp) : null,
    stock: Number(row.stock ?? 0),
    rating: Number(row.rating ?? 4.7),
    reviewCount: Number(row.review_count ?? 0),
    imageUrl: row.image_url || '',
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
    artworkKey: (row.artwork_key || 'smartphone') as ArtworkKey,
    variants: Array.isArray(row.variants) ? row.variants : [],
    specifications: row.specifications && typeof row.specifications === 'object' ? row.specifications : {},
    warrantyEn: row.warranty_en || '12-Month Local Egypt Warranty',
    warrantyAr: row.warranty_ar || 'ضمان محلي لمدة 12 شهراً في مصر',
    featured: Boolean(row.featured),
    isDeal: Boolean(row.is_deal),
    isActive: row.is_active !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSupabaseProfile(row: any): StoredProfile {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash || '',
    role: row.role === 'admin' ? 'admin' : 'customer',
    fullName: row.full_name || '',
    phone: row.phone || '',
    governorate: row.governorate || 'Cairo',
    city: row.city || '',
    address: row.address || '',
    preferredLanguage: row.preferred_language === 'ar' ? 'ar' : 'en',
    createdAt: row.created_at,
  };
}

function mapSupabaseOrder(row: any, items: OrderItem[], customer?: { fullName?: string; email?: string }): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    customerName: customer?.fullName || row.shipping_name,
    customerEmail: customer?.email || '',
    status: row.status as OrderStatus,
    paymentMethod: row.payment_method as PaymentMethod,
    subtotalEgp: Number(row.subtotal_egp),
    shippingEgp: Number(row.shipping_egp),
    totalEgp: Number(row.total_egp),
    shippingName: row.shipping_name,
    shippingPhone: row.shipping_phone,
    shippingGovernorate: row.shipping_governorate,
    shippingCity: row.shipping_city,
    shippingAddress: row.shipping_address,
    estimatedDelivery: row.estimated_delivery || '',
    trackingHistory: Array.isArray(row.tracking_history) ? row.tracking_history : [],
    items,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

class TechzoneDataStore {
  private supabase: SupabaseClient | null = null;
  private supabaseReady = false;
  private localDb: LocalDatabase;
  private initialized = false;

  constructor() {
    ensureDirectories();
    this.localDb = this.loadLocalDb();
    this.supabase = createSupabaseAdminClient();
  }

  private loadLocalDb(): LocalDatabase {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as LocalDatabase;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.profiles)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read local store file, recreating seed store:', err);
    }
    const seed = buildSeedLocalDatabase();
    this.saveLocalDb(seed);
    return seed;
  }

  private saveLocalDb(db: LocalDatabase = this.localDb): void {
    try {
      ensureDirectories();
      fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist local store:', err);
    }
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (!this.supabase) {
      return;
    }

    try {
      const { data, error } = await this.supabase.from('products').select('id').limit(1);
      if (error) {
        console.warn(
          'Supabase credentials detected, but schema tables are not ready yet. Run supabase/schema.sql in Supabase SQL Editor. Falling back to local store until tables exist.',
          error.message,
        );
        this.supabaseReady = false;
        return;
      }

      this.supabaseReady = true;

      if (!data || data.length === 0) {
        const rows = SEED_PRODUCTS.map((p) => ({
          id: p.id,
          sku: p.sku,
          name_en: p.nameEn,
          name_ar: p.nameAr,
          description_en: p.descriptionEn,
          description_ar: p.descriptionAr,
          category: p.category,
          brand: p.brand,
          price_egp: p.priceEgp,
          previous_price_egp: p.previousPriceEgp ?? null,
          stock: p.stock,
          rating: p.rating,
          review_count: p.reviewCount,
          image_url: p.imageUrl,
          gallery_urls: p.galleryUrls,
          artwork_key: p.artworkKey,
          variants: p.variants,
          specifications: p.specifications,
          warranty_en: p.warrantyEn,
          warranty_ar: p.warrantyAr,
          featured: p.featured,
          is_deal: p.isDeal,
          is_active: p.isActive,
        }));
        const { error: seedErr } = await this.supabase.from('products').upsert(rows, { onConflict: 'sku' });
        if (seedErr) {
          console.error('Failed to seed starter products into Supabase:', seedErr.message);
        }
      }

      // Subscribe to live order updates in Supabase Realtime
      this.supabase
        .channel('techzone-orders-realtime')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders' },
          async (payload: any) => {
            try {
              const orderId = payload?.new?.id;
              if (orderId) {
                const updated = await this.getOrderById(orderId);
                if (updated) {
                  storeEvents.emit('order-updated', updated);
                }
              }
            } catch (err) {
              console.error('Error processing Supabase realtime order update:', err);
            }
          },
        )
        .subscribe();
    } catch (err) {
      console.error('Supabase initialization warning (using local preview store):', err);
      this.supabaseReady = false;
    }
  }

  public isSupabaseConnected(): boolean {
    return this.supabaseReady;
  }

  // -------------------- AUTH & PROFILES --------------------

  public async getAdminAuthStatus(): Promise<{ adminEmail: string; requiresBootstrap: boolean }> {
    const adminEmail = getAdminEmail();
    if (getEnvAdminPassword()) {
      return { adminEmail, requiresBootstrap: false };
    }
    const existingAdmin = await this.findProfileByEmail(adminEmail);
    const hasClaimedHash = Boolean(existingAdmin && existingAdmin.role === 'admin' && existingAdmin.passwordHash);
    return { adminEmail, requiresBootstrap: !hasClaimedHash };
  }

  public async bootstrapAdmin(password: string, fullName = 'TECHZONE Administrator'): Promise<UserProfile> {
    const status = await this.getAdminAuthStatus();
    if (!status.requiresBootstrap) {
      throw new Error('Admin account is already configured.');
    }
    const adminEmail = status.adminEmail;
    const passwordHash = hashPassword(password);
    const now = new Date().toISOString();

    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .upsert(
          {
            email: adminEmail,
            password_hash: passwordHash,
            role: 'admin',
            full_name: fullName,
            governorate: 'Cairo',
            city: 'New Cairo',
            address: 'TECHZONE Egypt HQ',
            preferred_language: 'en',
            updated_at: now,
          },
          { onConflict: 'email' },
        )
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to configure admin profile');
      return toPublicProfile(mapSupabaseProfile(data));
    }

    const existingIdx = this.localDb.profiles.findIndex((p) => p.email.toLowerCase() === adminEmail);
    const profile: StoredProfile = {
      id: existingIdx >= 0 ? this.localDb.profiles[existingIdx].id : crypto.randomUUID(),
      email: adminEmail,
      passwordHash,
      role: 'admin',
      fullName,
      phone: '+20 2 2618 4000',
      governorate: 'Cairo',
      city: 'New Cairo',
      address: 'TECHZONE Egypt HQ',
      preferredLanguage: 'en',
      createdAt: existingIdx >= 0 ? this.localDb.profiles[existingIdx].createdAt : now,
    };
    if (existingIdx >= 0) {
      this.localDb.profiles[existingIdx] = profile;
    } else {
      this.localDb.profiles.push(profile);
    }
    this.saveLocalDb();
    return toPublicProfile(profile);
  }

  private async findProfileByEmail(email: string): Promise<StoredProfile | null> {
    const normalized = email.trim().toLowerCase();
    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('email', normalized)
        .maybeSingle();
      if (error || !data) return null;
      return mapSupabaseProfile(data);
    }
    return this.localDb.profiles.find((p) => p.email.toLowerCase() === normalized) || null;
  }

  public async getProfileById(id: string): Promise<UserProfile | null> {
    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error || !data) return null;
      return toPublicProfile(mapSupabaseProfile(data));
    }
    const found = this.localDb.profiles.find((p) => p.id === id);
    return found ? toPublicProfile(found) : null;
  }

  public async registerCustomer(input: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    governorate: string;
    city?: string;
    address?: string;
    preferredLanguage?: Language;
  }): Promise<UserProfile> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (normalizedEmail === getAdminEmail()) {
      throw new Error('This email is reserved for the store administrator.');
    }
    const existing = await this.findProfileByEmail(normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = hashPassword(input.password);
    const now = new Date().toISOString();

    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .insert({
          email: normalizedEmail,
          password_hash: passwordHash,
          role: 'customer',
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          governorate: input.governorate || 'Cairo',
          city: (input.city || '').trim(),
          address: (input.address || '').trim(),
          preferred_language: input.preferredLanguage === 'ar' ? 'ar' : 'en',
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Registration failed');
      return toPublicProfile(mapSupabaseProfile(data));
    }

    const profile: StoredProfile = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      passwordHash,
      role: 'customer',
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      governorate: input.governorate || 'Cairo',
      city: (input.city || '').trim(),
      address: (input.address || '').trim(),
      preferredLanguage: input.preferredLanguage === 'ar' ? 'ar' : 'en',
      createdAt: now,
    };
    this.localDb.profiles.push(profile);
    this.saveLocalDb();
    return toPublicProfile(profile);
  }

  public async authenticateUser(email: string, password: string): Promise<UserProfile | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const adminEmail = getAdminEmail();
    const envAdminPassword = getEnvAdminPassword();

    if (normalizedEmail === adminEmail && envAdminPassword) {
      if (!timingSafeSecretMatch(password, envAdminPassword)) {
        return null;
      }
      let existing = await this.findProfileByEmail(adminEmail);
      if (!existing) {
        const now = new Date().toISOString();
        const hash = hashPassword(crypto.randomBytes(24).toString('hex'));
        if (this.supabaseReady && this.supabase) {
          const { data } = await this.supabase
            .from('profiles')
            .insert({
              email: adminEmail,
              password_hash: hash,
              role: 'admin',
              full_name: 'TECHZONE Administrator',
              governorate: 'Cairo',
              city: 'New Cairo',
              address: 'TECHZONE Egypt HQ',
              preferred_language: 'en',
            })
            .select('*')
            .single();
          if (data) return toPublicProfile(mapSupabaseProfile(data));
        } else {
          const created: StoredProfile = {
            id: crypto.randomUUID(),
            email: adminEmail,
            passwordHash: hash,
            role: 'admin',
            fullName: 'TECHZONE Administrator',
            phone: '+20 2 2618 4000',
            governorate: 'Cairo',
            city: 'New Cairo',
            address: 'TECHZONE Egypt HQ',
            preferredLanguage: 'en',
            createdAt: now,
          };
          this.localDb.profiles.push(created);
          this.saveLocalDb();
          existing = created;
        }
      }
      if (existing) {
        return toPublicProfile({ ...existing, role: 'admin' });
      }
    }

    const found = await this.findProfileByEmail(normalizedEmail);
    if (!found) return null;
    if (!verifyPassword(password, found.passwordHash)) return null;
    return toPublicProfile(found);
  }

  public async updateProfile(
    userId: string,
    updates: {
      fullName?: string;
      phone?: string;
      governorate?: string;
      city?: string;
      address?: string;
      preferredLanguage?: Language;
    },
  ): Promise<UserProfile | null> {
    const now = new Date().toISOString();
    if (this.supabaseReady && this.supabase) {
      const payload: Record<string, unknown> = { updated_at: now };
      if (typeof updates.fullName === 'string') payload.full_name = updates.fullName.trim();
      if (typeof updates.phone === 'string') payload.phone = updates.phone.trim();
      if (typeof updates.governorate === 'string') payload.governorate = updates.governorate;
      if (typeof updates.city === 'string') payload.city = updates.city.trim();
      if (typeof updates.address === 'string') payload.address = updates.address.trim();
      if (updates.preferredLanguage === 'en' || updates.preferredLanguage === 'ar') {
        payload.preferred_language = updates.preferredLanguage;
      }
      const { data, error } = await this.supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select('*')
        .single();
      if (error || !data) return null;
      return toPublicProfile(mapSupabaseProfile(data));
    }

    const profile = this.localDb.profiles.find((p) => p.id === userId);
    if (!profile) return null;
    if (typeof updates.fullName === 'string') profile.fullName = updates.fullName.trim();
    if (typeof updates.phone === 'string') profile.phone = updates.phone.trim();
    if (typeof updates.governorate === 'string') profile.governorate = updates.governorate;
    if (typeof updates.city === 'string') profile.city = updates.city.trim();
    if (typeof updates.address === 'string') profile.address = updates.address.trim();
    if (updates.preferredLanguage === 'en' || updates.preferredLanguage === 'ar') {
      profile.preferredLanguage = updates.preferredLanguage;
    }
    this.saveLocalDb();
    return toPublicProfile(profile);
  }

  // -------------------- PRODUCTS & IMAGE STORAGE --------------------

  public async listProducts(includeInactive = false): Promise<Product[]> {
    if (this.supabaseReady && this.supabase) {
      let query = this.supabase.from('products').select('*').order('created_at', { ascending: false });
      if (!includeInactive) {
        query = query.eq('is_active', true);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data || []).map(mapSupabaseProduct);
    }
    const items = includeInactive
      ? this.localDb.products
      : this.localDb.products.filter((p) => p.isActive);
    return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public async getProductById(id: string): Promise<Product | null> {
    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error || !data) return null;
      return mapSupabaseProduct(data);
    }
    return this.localDb.products.find((p) => p.id === id) || null;
  }

  public async saveProductImage(file: {
    buffer: Buffer;
    mimetype: string;
    originalname: string;
  }): Promise<{ url: string; storageProvider: 'supabase' | 'local' }> {
    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/avif': '.avif',
    };
    const ext = extMap[file.mimetype] || '.jpg';
    const fileName = `prod_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;

    if (this.supabaseReady && this.supabase) {
      const storagePath = `catalog/${fileName}`;
      const { error } = await this.supabase.storage
        .from('product-images')
        .upload(storagePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });
      if (!error) {
        const { data: pub } = this.supabase.storage.from('product-images').getPublicUrl(storagePath);
        if (pub?.publicUrl) {
          return { url: pub.publicUrl, storageProvider: 'supabase' };
        }
      } else {
        console.warn('Supabase storage upload warning, storing locally:', error.message);
      }
    }

    ensureDirectories();
    const safeName = path.basename(fileName);
    const fullPath = path.resolve(UPLOADS_DIR, safeName);
    if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) {
      throw new Error('Invalid upload path');
    }
    fs.writeFileSync(fullPath, file.buffer);
    return { url: `/uploads/${safeName}`, storageProvider: 'local' };
  }

  public async createProduct(
    input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Product> {
    const now = new Date().toISOString();
    const sku = input.sku?.trim() || `TZ-${Date.now().toString().slice(-6)}`;

    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('products')
        .insert({
          sku,
          name_en: input.nameEn.trim(),
          name_ar: (input.nameAr || input.nameEn).trim(),
          description_en: (input.descriptionEn || '').trim(),
          description_ar: (input.descriptionAr || input.descriptionEn || '').trim(),
          category: input.category,
          brand: input.brand.trim(),
          price_egp: input.priceEgp,
          previous_price_egp: input.previousPriceEgp ?? null,
          stock: input.stock,
          rating: input.rating ?? 4.8,
          review_count: input.reviewCount ?? 0,
          image_url: input.imageUrl || '',
          gallery_urls: input.galleryUrls || [],
          artwork_key: input.artworkKey || 'smartphone',
          variants: input.variants || [],
          specifications: input.specifications || {},
          warranty_en: input.warrantyEn || '12-Month Local Egypt Warranty',
          warranty_ar: input.warrantyAr || 'ضمان محلي لمدة 12 شهراً في مصر',
          featured: Boolean(input.featured),
          is_deal: Boolean(input.isDeal),
          is_active: input.isActive !== false,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to create product');
      return mapSupabaseProduct(data);
    }

    const created: Product = {
      ...input,
      id: crypto.randomUUID(),
      sku,
      nameEn: input.nameEn.trim(),
      nameAr: (input.nameAr || input.nameEn).trim(),
      createdAt: now,
      updatedAt: now,
    };
    this.localDb.products.unshift(created);
    this.saveLocalDb();
    return created;
  }

  public async updateProduct(
    id: string,
    updates: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>,
  ): Promise<Product | null> {
    const now = new Date().toISOString();
    if (this.supabaseReady && this.supabase) {
      const payload: Record<string, unknown> = { updated_at: now };
      if (updates.sku !== undefined) payload.sku = updates.sku.trim();
      if (updates.nameEn !== undefined) payload.name_en = updates.nameEn.trim();
      if (updates.nameAr !== undefined) payload.name_ar = updates.nameAr.trim();
      if (updates.descriptionEn !== undefined) payload.description_en = updates.descriptionEn.trim();
      if (updates.descriptionAr !== undefined) payload.description_ar = updates.descriptionAr.trim();
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.brand !== undefined) payload.brand = updates.brand.trim();
      if (updates.priceEgp !== undefined) payload.price_egp = updates.priceEgp;
      if (updates.previousPriceEgp !== undefined) payload.previous_price_egp = updates.previousPriceEgp;
      if (updates.stock !== undefined) payload.stock = updates.stock;
      if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl;
      if (updates.galleryUrls !== undefined) payload.gallery_urls = updates.galleryUrls;
      if (updates.artworkKey !== undefined) payload.artwork_key = updates.artworkKey;
      if (updates.variants !== undefined) payload.variants = updates.variants;
      if (updates.specifications !== undefined) payload.specifications = updates.specifications;
      if (updates.warrantyEn !== undefined) payload.warranty_en = updates.warrantyEn;
      if (updates.warrantyAr !== undefined) payload.warranty_ar = updates.warrantyAr;
      if (updates.featured !== undefined) payload.featured = updates.featured;
      if (updates.isDeal !== undefined) payload.is_deal = updates.isDeal;
      if (updates.isActive !== undefined) payload.is_active = updates.isActive;

      const { data, error } = await this.supabase
        .from('products')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) return null;
      return mapSupabaseProduct(data);
    }

    const product = this.localDb.products.find((p) => p.id === id);
    if (!product) return null;
    Object.assign(product, updates, { updatedAt: now });
    this.saveLocalDb();
    return product;
  }

  public async deleteProduct(id: string): Promise<boolean> {
    if (this.supabaseReady && this.supabase) {
      const { error } = await this.supabase.from('products').delete().eq('id', id);
      return !error;
    }
    const before = this.localDb.products.length;
    this.localDb.products = this.localDb.products.filter((p) => p.id !== id);
    if (this.localDb.products.length < before) {
      this.saveLocalDb();
      return true;
    }
    return false;
  }

  // -------------------- WISHLIST --------------------

  public async getWishlist(userId: string): Promise<string[]> {
    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('wishlist_items')
        .select('product_id')
        .eq('user_id', userId);
      if (error) return [];
      return (data || []).map((r: any) => r.product_id);
    }
    return this.localDb.wishlists[userId] || [];
  }

  public async addToWishlist(userId: string, productId: string): Promise<string[]> {
    if (this.supabaseReady && this.supabase) {
      await this.supabase
        .from('wishlist_items')
        .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });
      return this.getWishlist(userId);
    }
    const list = this.localDb.wishlists[userId] || [];
    if (!list.includes(productId)) {
      list.push(productId);
      this.localDb.wishlists[userId] = list;
      this.saveLocalDb();
    }
    return list;
  }

  public async removeFromWishlist(userId: string, productId: string): Promise<string[]> {
    if (this.supabaseReady && this.supabase) {
      await this.supabase
        .from('wishlist_items')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
      return this.getWishlist(userId);
    }
    const list = (this.localDb.wishlists[userId] || []).filter((id) => id !== productId);
    this.localDb.wishlists[userId] = list;
    this.saveLocalDb();
    return list;
  }

  // -------------------- ORDERS & LIVE TRACKING --------------------

  public async getOrderById(orderId: string): Promise<Order | null> {
    if (this.supabaseReady && this.supabase) {
      const { data: orderRow, error } = await this.supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .maybeSingle();
      if (error || !orderRow) return null;

      const { data: itemRows } = await this.supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId);
      const profile = await this.getProfileById(orderRow.user_id);

      const items: OrderItem[] = (itemRows || []).map((it: any) => ({
        id: it.id,
        productId: it.product_id,
        productNameEn: it.product_name_en,
        productNameAr: it.product_name_ar,
        imageUrl: it.image_url || '',
        artworkKey: (it.artwork_key || 'smartphone') as ArtworkKey,
        quantity: Number(it.quantity),
        unitPriceEgp: Number(it.unit_price_egp),
        selectedVariants: it.selected_variants || {},
      }));
      return mapSupabaseOrder(orderRow, items, {
        fullName: profile?.fullName,
        email: profile?.email,
      });
    }
    return this.localDb.orders.find((o) => o.id === orderId) || null;
  }

  public async listOrdersForUser(userId: string): Promise<Order[]> {
    if (this.supabaseReady && this.supabase) {
      const { data: orderRows, error } = await this.supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error || !orderRows) return [];

      const orderIds = orderRows.map((o: any) => o.id);
      const { data: allItems } = orderIds.length
        ? await this.supabase.from('order_items').select('*').in('order_id', orderIds)
        : { data: [] };

      const itemsByOrder = new Map<string, OrderItem[]>();
      for (const it of allItems || []) {
        const list = itemsByOrder.get(it.order_id) || [];
        list.push({
          id: it.id,
          productId: it.product_id,
          productNameEn: it.product_name_en,
          productNameAr: it.product_name_ar,
          imageUrl: it.image_url || '',
          artworkKey: (it.artwork_key || 'smartphone') as ArtworkKey,
          quantity: Number(it.quantity),
          unitPriceEgp: Number(it.unit_price_egp),
          selectedVariants: it.selected_variants || {},
        });
        itemsByOrder.set(it.order_id, list);
      }

      return orderRows.map((row: any) => mapSupabaseOrder(row, itemsByOrder.get(row.id) || []));
    }

    return this.localDb.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public async listAllOrders(): Promise<Order[]> {
    if (this.supabaseReady && this.supabase) {
      const { data: orderRows, error } = await this.supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error || !orderRows) return [];

      const orderIds = orderRows.map((o: any) => o.id);
      const [{ data: allItems }, { data: allProfiles }] = await Promise.all([
        orderIds.length
          ? this.supabase.from('order_items').select('*').in('order_id', orderIds)
          : Promise.resolve({ data: [] as any[] }),
        this.supabase.from('profiles').select('id, full_name, email'),
      ]);

      const profileMap = new Map<string, { fullName: string; email: string }>();
      for (const p of allProfiles || []) {
        profileMap.set(p.id, { fullName: p.full_name, email: p.email });
      }

      const itemsByOrder = new Map<string, OrderItem[]>();
      for (const it of allItems || []) {
        const list = itemsByOrder.get(it.order_id) || [];
        list.push({
          id: it.id,
          productId: it.product_id,
          productNameEn: it.product_name_en,
          productNameAr: it.product_name_ar,
          imageUrl: it.image_url || '',
          artworkKey: (it.artwork_key || 'smartphone') as ArtworkKey,
          quantity: Number(it.quantity),
          unitPriceEgp: Number(it.unit_price_egp),
          selectedVariants: it.selected_variants || {},
        });
        itemsByOrder.set(it.order_id, list);
      }

      return orderRows.map((row: any) =>
        mapSupabaseOrder(row, itemsByOrder.get(row.id) || [], profileMap.get(row.user_id)),
      );
    }

    return [...this.localDb.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public async createOrder(input: {
    userId: string;
    paymentMethod: PaymentMethod;
    shippingName: string;
    shippingPhone: string;
    shippingGovernorate: string;
    shippingCity: string;
    shippingAddress: string;
    items: { productId: string; quantity: number; selectedVariants?: Record<string, string> }[];
  }): Promise<Order> {
    if (!input.items || input.items.length === 0) {
      throw new Error('Your cart is empty.');
    }

    const catalog = await this.listProducts(true);
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));
    const resolvedItems: OrderItem[] = [];
    let subtotalEgp = 0;

    for (const reqItem of input.items) {
      const qty = Math.max(1, Math.min(20, Math.floor(Number(reqItem.quantity) || 1)));
      const product = catalogMap.get(reqItem.productId);
      if (!product || !product.isActive) {
        throw new Error('One or more products are no longer available.');
      }
      if (product.stock < qty) {
        throw new Error(`Insufficient stock for ${product.nameEn}.`);
      }
      subtotalEgp += product.priceEgp * qty;
      resolvedItems.push({
        id: crypto.randomUUID(),
        productId: product.id,
        productNameEn: product.nameEn,
        productNameAr: product.nameAr,
        imageUrl: product.imageUrl,
        artworkKey: product.artworkKey,
        quantity: qty,
        unitPriceEgp: product.priceEgp,
        selectedVariants: reqItem.selectedVariants || {},
      });
    }

    const govInfo =
      EGYPT_GOVERNORATES.find((g) => g.id === input.shippingGovernorate) || EGYPT_GOVERNORATES[0];
    const shippingEgp = subtotalEgp >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : govInfo.shippingFeeEgp;
    const totalEgp = subtotalEgp + shippingEgp;
    const now = new Date().toISOString();
    const orderNumber = `TZ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const estimatedDelivery = `${govInfo.etaDays} business days (${govInfo.nameEn})`;

    const paymentLabelEn: Record<PaymentMethod, string> = {
      cod: 'Cash on Delivery',
      card: 'Demo Card Checkout',
      instapay: 'InstaPay Egypt',
      vodafone_cash: 'Vodafone Cash',
    };
    const paymentLabelAr: Record<PaymentMethod, string> = {
      cod: 'الدفع عند الاستلام',
      card: 'بطاقة بنكية (تجريبي)',
      instapay: 'إنستا باي مصر',
      vodafone_cash: 'فودافون كاش',
    };

    const initialTracking: TrackingEvent[] = [
      {
        status: 'pending',
        locationEn: 'TECHZONE Online Store',
        locationAr: 'متجر تيك زون الإلكتروني',
        noteEn: `Order placed via ${paymentLabelEn[input.paymentMethod]}.`,
        noteAr: `تم استلام الطلب عبر ${paymentLabelAr[input.paymentMethod]}.`,
        timestamp: now,
      },
    ];

    // Decrement product inventory
    for (const item of resolvedItems) {
      if (item.productId) {
        const prod = catalogMap.get(item.productId);
        if (prod) {
          await this.updateProduct(prod.id, { stock: Math.max(0, prod.stock - item.quantity) });
        }
      }
    }

    const profile = await this.getProfileById(input.userId);

    if (this.supabaseReady && this.supabase) {
      const { data: orderRow, error: orderErr } = await this.supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: input.userId,
          status: 'pending',
          payment_method: input.paymentMethod,
          subtotal_egp: subtotalEgp,
          shipping_egp: shippingEgp,
          total_egp: totalEgp,
          shipping_name: input.shippingName.trim(),
          shipping_phone: input.shippingPhone.trim(),
          shipping_governorate: govInfo.id,
          shipping_city: input.shippingCity.trim(),
          shipping_address: input.shippingAddress.trim(),
          estimated_delivery: estimatedDelivery,
          tracking_history: initialTracking,
        })
        .select('*')
        .single();

      if (orderErr || !orderRow) {
        throw new Error(orderErr?.message || 'Failed to create order in Supabase');
      }

      const itemPayloads = resolvedItems.map((it) => ({
        order_id: orderRow.id,
        product_id: it.productId,
        product_name_en: it.productNameEn,
        product_name_ar: it.productNameAr,
        image_url: it.imageUrl,
        artwork_key: it.artworkKey,
        quantity: it.quantity,
        unit_price_egp: it.unitPriceEgp,
        selected_variants: it.selectedVariants,
      }));
      await this.supabase.from('order_items').insert(itemPayloads);

      const created = mapSupabaseOrder(orderRow, resolvedItems, {
        fullName: profile?.fullName,
        email: profile?.email,
      });
      storeEvents.emit('order-updated', created);
      return created;
    }

    const order: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      userId: input.userId,
      customerName: profile?.fullName || input.shippingName,
      customerEmail: profile?.email || '',
      status: 'pending',
      paymentMethod: input.paymentMethod,
      subtotalEgp,
      shippingEgp,
      totalEgp,
      shippingName: input.shippingName.trim(),
      shippingPhone: input.shippingPhone.trim(),
      shippingGovernorate: govInfo.id,
      shippingCity: input.shippingCity.trim(),
      shippingAddress: input.shippingAddress.trim(),
      estimatedDelivery,
      trackingHistory: initialTracking,
      items: resolvedItems,
      createdAt: now,
      updatedAt: now,
    };

    this.localDb.orders.unshift(order);
    this.saveLocalDb();
    storeEvents.emit('order-updated', order);
    return order;
  }

  public async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    noteEn?: string,
    locationEn?: string,
  ): Promise<Order | null> {
    const existing = await this.getOrderById(orderId);
    if (!existing) return null;

    const now = new Date().toISOString();
    const defaultLocations: Record<OrderStatus, { en: string; ar: string; noteEn: string; noteAr: string }> = {
      pending: {
        en: 'TECHZONE Online Store',
        ar: 'متجر تيك زون الإلكتروني',
        noteEn: 'Order received and awaiting confirmation.',
        noteAr: 'تم استلام الطلب وبانتظار التأكيد.',
      },
      confirmed: {
        en: 'Cairo Fulfillment Center',
        ar: 'مركز تجهيز القاهرة',
        noteEn: 'Order confirmed and inventory reserved.',
        noteAr: 'تم تأكيد الطلب وحجز المخزون.',
      },
      packed: {
        en: 'Cairo Fulfillment Center',
        ar: 'مركز تجهيز القاهرة',
        noteEn: 'Packed with tamper-evident TECHZONE warranty seal.',
        noteAr: 'تم التغليف المحكم بختم ضمان تيك زون.',
      },
      in_transit: {
        en: `${existing.shippingGovernorate} Regional Hub`,
        ar: `مركز التوزيع الإقليمي - ${existing.shippingGovernorate}`,
        noteEn: 'Shipment dispatched and in transit to governorate hub.',
        noteAr: 'تم شحن الطلب وهو في الطريق إلى مركز المحافظة.',
      },
      out_for_delivery: {
        en: `${existing.shippingCity || existing.shippingGovernorate}`,
        ar: `${existing.shippingCity || existing.shippingGovernorate}`,
        noteEn: 'Courier is out for delivery to your address.',
        noteAr: 'المندوب في طريقه لتسليم الطلب إلى عنوانك.',
      },
      delivered: {
        en: `${existing.shippingCity || existing.shippingGovernorate}`,
        ar: `${existing.shippingCity || existing.shippingGovernorate}`,
        noteEn: 'Order delivered successfully.',
        noteAr: 'تم تسليم الطلب بنجاح.',
      },
      cancelled: {
        en: 'TECHZONE Dispatch Desk',
        ar: 'قسم الشحن في تيك زون',
        noteEn: 'Order cancelled.',
        noteAr: 'تم إلغاء الطلب.',
      },
    };

    const fallback = defaultLocations[status];
    const newEvent: TrackingEvent = {
      status,
      locationEn: locationEn?.trim() || fallback.en,
      locationAr: locationEn?.trim() || fallback.ar,
      noteEn: noteEn?.trim() || fallback.noteEn,
      noteAr: noteEn?.trim() || fallback.noteAr,
      timestamp: now,
    };

    const nextHistory = [...existing.trackingHistory, newEvent];

    if (this.supabaseReady && this.supabase) {
      const { error } = await this.supabase
        .from('orders')
        .update({
          status,
          tracking_history: nextHistory,
          estimated_delivery: status === 'delivered' ? 'Delivered' : existing.estimatedDelivery,
          updated_at: now,
        })
        .eq('id', orderId);
      if (error) throw new Error(error.message);
      const updated = await this.getOrderById(orderId);
      if (updated) storeEvents.emit('order-updated', updated);
      return updated;
    }

    const localOrder = this.localDb.orders.find((o) => o.id === orderId);
    if (!localOrder) return null;
    localOrder.status = status;
    localOrder.trackingHistory = nextHistory;
    if (status === 'delivered') localOrder.estimatedDelivery = 'Delivered';
    localOrder.updatedAt = now;
    this.saveLocalDb();
    storeEvents.emit('order-updated', localOrder);
    return localOrder;
  }

  // -------------------- SUPPORT TICKETS --------------------

  public async listSupportTickets(userId?: string): Promise<SupportTicket[]> {
    if (this.supabaseReady && this.supabase) {
      let query = this.supabase
        .from('support_tickets')
        .select('*')
        .order('updated_at', { ascending: false });
      if (userId) query = query.eq('user_id', userId);
      const [{ data: rows, error }, { data: profiles }] = await Promise.all([
        query,
        this.supabase.from('profiles').select('id, full_name, email'),
      ]);
      if (error || !rows) return [];
      const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
      return rows.map((r: any) => {
        const prof = profileMap.get(r.user_id);
        return {
          id: r.id,
          userId: r.user_id,
          customerName: prof?.full_name || 'Customer',
          customerEmail: prof?.email || '',
          orderNumber: r.order_number,
          subject: r.subject,
          status: r.status,
          messages: Array.isArray(r.messages) ? r.messages : [],
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        };
      });
    }

    const list = userId
      ? this.localDb.supportTickets.filter((t) => t.userId === userId)
      : this.localDb.supportTickets;
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  public async createSupportTicket(input: {
    userId: string;
    subject: string;
    message: string;
    orderNumber?: string;
  }): Promise<SupportTicket> {
    const profile = await this.getProfileById(input.userId);
    const now = new Date().toISOString();
    const initialMsg: SupportMessage = {
      id: crypto.randomUUID(),
      senderRole: 'customer',
      senderName: profile?.fullName || 'Customer',
      body: input.message.trim(),
      createdAt: now,
    };

    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('support_tickets')
        .insert({
          user_id: input.userId,
          order_number: input.orderNumber?.trim() || null,
          subject: input.subject.trim(),
          status: 'open',
          messages: [initialMsg],
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to create support ticket');
      return {
        id: data.id,
        userId: data.user_id,
        customerName: profile?.fullName || 'Customer',
        customerEmail: profile?.email || '',
        orderNumber: data.order_number,
        subject: data.subject,
        status: data.status,
        messages: [initialMsg],
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }

    const ticket: SupportTicket = {
      id: crypto.randomUUID(),
      userId: input.userId,
      customerName: profile?.fullName || 'Customer',
      customerEmail: profile?.email || '',
      orderNumber: input.orderNumber?.trim() || null,
      subject: input.subject.trim(),
      status: 'open',
      messages: [initialMsg],
      createdAt: now,
      updatedAt: now,
    };
    this.localDb.supportTickets.unshift(ticket);
    this.saveLocalDb();
    return ticket;
  }

  public async replyToSupportTicket(
    ticketId: string,
    senderRole: 'customer' | 'admin',
    senderName: string,
    body: string,
    requesterUserId: string,
  ): Promise<SupportTicket | null> {
    const now = new Date().toISOString();
    const msg: SupportMessage = {
      id: crypto.randomUUID(),
      senderRole,
      senderName,
      body: body.trim(),
      createdAt: now,
    };

    if (this.supabaseReady && this.supabase) {
      const { data: existing } = await this.supabase
        .from('support_tickets')
        .select('*')
        .eq('id', ticketId)
        .maybeSingle();
      if (!existing) return null;
      if (senderRole === 'customer' && existing.user_id !== requesterUserId) {
        throw new Error('Forbidden');
      }
      const nextMessages = [...(Array.isArray(existing.messages) ? existing.messages : []), msg];
      const nextStatus = senderRole === 'admin' ? 'replied' : 'open';
      const { data: updated, error } = await this.supabase
        .from('support_tickets')
        .update({ messages: nextMessages, status: nextStatus, updated_at: now })
        .eq('id', ticketId)
        .select('*')
        .single();
      if (error || !updated) return null;
      const prof = await this.getProfileById(updated.user_id);
      return {
        id: updated.id,
        userId: updated.user_id,
        customerName: prof?.fullName || 'Customer',
        customerEmail: prof?.email || '',
        orderNumber: updated.order_number,
        subject: updated.subject,
        status: updated.status,
        messages: nextMessages,
        createdAt: updated.created_at,
        updatedAt: updated.updated_at,
      };
    }

    const ticket = this.localDb.supportTickets.find((t) => t.id === ticketId);
    if (!ticket) return null;
    if (senderRole === 'customer' && ticket.userId !== requesterUserId) {
      throw new Error('Forbidden');
    }
    ticket.messages.push(msg);
    ticket.status = senderRole === 'admin' ? 'replied' : 'open';
    ticket.updatedAt = now;
    this.saveLocalDb();
    return ticket;
  }

  public async updateSupportTicketStatus(
    ticketId: string,
    status: 'open' | 'replied' | 'resolved',
  ): Promise<SupportTicket | null> {
    const now = new Date().toISOString();
    if (this.supabaseReady && this.supabase) {
      const { data, error } = await this.supabase
        .from('support_tickets')
        .update({ status, updated_at: now })
        .eq('id', ticketId)
        .select('*')
        .single();
      if (error || !data) return null;
      const prof = await this.getProfileById(data.user_id);
      return {
        id: data.id,
        userId: data.user_id,
        customerName: prof?.fullName || 'Customer',
        customerEmail: prof?.email || '',
        orderNumber: data.order_number,
        subject: data.subject,
        status: data.status,
        messages: Array.isArray(data.messages) ? data.messages : [],
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }
    const ticket = this.localDb.supportTickets.find((t) => t.id === ticketId);
    if (!ticket) return null;
    ticket.status = status;
    ticket.updatedAt = now;
    this.saveLocalDb();
    return ticket;
  }

  // -------------------- ADMIN ANALYTICS & CUSTOMERS --------------------

  public async listCustomerSummaries(): Promise<AdminCustomerSummary[]> {
    let customerProfiles: UserProfile[] = [];
    if (this.supabaseReady && this.supabase) {
      const { data } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('role', 'customer')
        .order('created_at', { ascending: false });
      customerProfiles = (data || []).map((r: any) => toPublicProfile(mapSupabaseProfile(r)));
    } else {
      customerProfiles = this.localDb.profiles
        .filter((p) => p.role === 'customer')
        .map(toPublicProfile);
    }

    const orders = await this.listAllOrders();
    const orderStats = new Map<string, { count: number; spent: number; lastOrderAt: string | null }>();
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const cur = orderStats.get(o.userId) || { count: 0, spent: 0, lastOrderAt: null };
      cur.count += 1;
      cur.spent += o.totalEgp;
      if (!cur.lastOrderAt || o.createdAt > cur.lastOrderAt) {
        cur.lastOrderAt = o.createdAt;
      }
      orderStats.set(o.userId, cur);
    }

    return customerProfiles
      .map((p) => {
        const stats = orderStats.get(p.id) || { count: 0, spent: 0, lastOrderAt: null };
        return {
          id: p.id,
          fullName: p.fullName,
          email: p.email,
          phone: p.phone,
          governorate: p.governorate,
          city: p.city,
          ordersCount: stats.count,
          totalSpentEgp: stats.spent,
          lastOrderAt: stats.lastOrderAt,
          createdAt: p.createdAt,
        };
      })
      .sort((a, b) => b.totalSpentEgp - a.totalSpentEgp);
  }

  public async getAdminAnalytics(): Promise<AdminAnalytics> {
    const [products, orders, customers, tickets] = await Promise.all([
      this.listProducts(true),
      this.listAllOrders(),
      this.listCustomerSummaries(),
      this.listSupportTickets(),
    ]);

    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenueEgp = validOrders.reduce((sum, o) => sum + o.totalEgp, 0);
    const totalOrders = orders.length;
    const activeOrders = orders.filter(
      (o) => o.status !== 'delivered' && o.status !== 'cancelled',
    ).length;
    const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;
    const averageOrderValueEgp = validOrders.length > 0 ? Math.round(totalRevenueEgp / validOrders.length) : 0;
    const lowStockProducts = products.filter((p) => p.isActive && p.stock <= 5).length;
    const openTickets = tickets.filter((t) => t.status !== 'resolved').length;

    // Group revenue by month (last 6 months + current)
    const monthLabels = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
    const baseMonthly: Record<string, { revenueEgp: number; orders: number }> = {
      Jun: { revenueEgp: 142000, orders: 4 },
      Jul: { revenueEgp: 186500, orders: 6 },
      Aug: { revenueEgp: 218000, orders: 7 },
      Sep: { revenueEgp: 254000, orders: 8 },
      Oct: { revenueEgp: 312000, orders: 10 },
      Nov: { revenueEgp: 0, orders: 0 },
    };

    for (const o of validOrders) {
      const d = new Date(o.createdAt);
      const label = d.toLocaleString('en-US', { month: 'short' });
      if (baseMonthly[label]) {
        baseMonthly[label].revenueEgp += o.totalEgp;
        baseMonthly[label].orders += 1;
      } else {
        baseMonthly.Nov.revenueEgp += o.totalEgp;
        baseMonthly.Nov.orders += 1;
      }
    }

    const revenueByMonth = monthLabels.map((month) => ({
      month,
      revenueEgp: Math.round(baseMonthly[month].revenueEgp),
      orders: baseMonthly[month].orders,
    }));

    // Sales by category
    const productCatMap = new Map(products.map((p) => [p.id, p.category]));
    const catTotals = new Map<CategoryId, { revenueEgp: number; units: number }>();
    for (const o of validOrders) {
      for (const item of o.items) {
        const cat = (item.productId && productCatMap.get(item.productId)) || 'smartphones';
        const cur = catTotals.get(cat) || { revenueEgp: 0, units: 0 };
        cur.revenueEgp += item.unitPriceEgp * item.quantity;
        cur.units += item.quantity;
        catTotals.set(cat, cur);
      }
    }
    const salesByCategory = Array.from(catTotals.entries())
      .map(([category, val]) => ({ category, ...val }))
      .sort((a, b) => b.revenueEgp - a.revenueEgp);

    // Orders by Egyptian governorate
    const govTotals = new Map<string, { orders: number; revenueEgp: number }>();
    for (const o of validOrders) {
      const gov = o.shippingGovernorate || 'Cairo';
      const cur = govTotals.get(gov) || { orders: 0, revenueEgp: 0 };
      cur.orders += 1;
      cur.revenueEgp += o.totalEgp;
      govTotals.set(gov, cur);
    }
    const ordersByGovernorate = Array.from(govTotals.entries())
      .map(([governorate, val]) => ({ governorate, ...val }))
      .sort((a, b) => b.revenueEgp - a.revenueEgp);

    return {
      totalRevenueEgp,
      totalOrders,
      activeOrders,
      deliveredOrders,
      totalCustomers: customers.length,
      averageOrderValueEgp,
      lowStockProducts,
      openTickets,
      revenueByMonth,
      salesByCategory,
      ordersByGovernorate,
      topCustomers: customers.slice(0, 8),
    };
  }
}

export const dataStore = new TechzoneDataStore();
