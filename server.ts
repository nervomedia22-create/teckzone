import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { EGYPT_GOVERNORATES, FREE_SHIPPING_THRESHOLD_EGP } from './src/data/seedCatalog.ts';
import type { Order, OrderStatus, PaymentMethod, PublicAppConfig } from './src/types.ts';
import {
  consumeSseTicket,
  createSseTicket,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from './server/auth.ts';
import { dataStore, storeEvents, UPLOADS_DIR } from './server/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthRequest extends Request {
  auth?: SessionPayload;
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['cod', 'card', 'instapay', 'vodafone_cash'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported image type. Use JPEG, PNG, WebP, or AVIF.'));
    }
  },
});

function hasValidImageMagicBytes(buf: Buffer, mimetype: string): boolean {
  if (!buf || buf.length < 12) return false;
  if (mimetype === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mimetype === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimetype === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimetype === 'image/avif') {
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  return false;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required' });
    return;
  }
  next();
}

async function startServer() {
  await dataStore.init();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Safe local uploads serving with strict path traversal guard
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(String(req.params.filename || ''));
    if (!safeName || safeName.includes('..')) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  // -------------------- PUBLIC CONFIG & CATALOG --------------------

  app.get('/api/config/public', (_req: Request, res: Response) => {
    const config: PublicAppConfig = {
      storeName: 'TECHZONE Egypt',
      currency: 'EGP',
      supabaseConnected: dataStore.isSupabaseConnected(),
      freeShippingThresholdEgp: FREE_SHIPPING_THRESHOLD_EGP,
      governorates: EGYPT_GOVERNORATES,
    };
    res.json(config);
  });

  app.get('/api/products', async (req: Request, res: Response) => {
    try {
      const includeAll = req.query.includeInactive === 'true';
      let allowInactive = false;
      if (includeAll && req.headers.authorization?.startsWith('Bearer ')) {
        const parsed = verifySessionToken(req.headers.authorization.slice(7).trim());
        allowInactive = parsed?.role === 'admin';
      }
      const products = await dataStore.listProducts(allowInactive);
      res.json({ products });
    } catch (err: any) {
      console.error('GET /api/products error:', err);
      res.status(500).json({ error: 'Failed to load products' });
    }
  });

  app.get('/api/products/:id', async (req: Request, res: Response) => {
    try {
      const product = await dataStore.getProductById(String(req.params.id));
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      res.json({ product });
    } catch (err) {
      console.error('GET /api/products/:id error:', err);
      res.status(500).json({ error: 'Failed to load product' });
    }
  });

  // -------------------- AUTHENTICATION --------------------

  app.get('/api/auth/admin-status', async (_req: Request, res: Response) => {
    try {
      const status = await dataStore.getAdminAuthStatus();
      res.json(status);
    } catch {
      res.status(500).json({ error: 'Unable to check admin status' });
    }
  });

  app.post('/api/auth/admin-bootstrap', async (req: Request, res: Response) => {
    try {
      const { password, fullName } = req.body || {};
      if (typeof password !== 'string' || password.length < 8) {
        res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
        return;
      }
      const user = await dataStore.bootstrapAdmin(
        password,
        typeof fullName === 'string' && fullName.trim() ? fullName.trim() : 'TECHZONE Administrator',
      );
      const token = signSessionToken({ userId: user.id, email: user.email, role: 'admin' });
      res.status(201).json({ token, user });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to set up admin account' });
    }
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { email, password, fullName, phone, governorate, city, address, preferredLanguage } =
        req.body || {};
      if (typeof email !== 'string' || !email.includes('@') || email.length > 160) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      const user = await dataStore.registerCustomer({
        email,
        password,
        fullName,
        phone: typeof phone === 'string' ? phone : '',
        governorate: typeof governorate === 'string' ? governorate : 'Cairo',
        city: typeof city === 'string' ? city : '',
        address: typeof address === 'string' ? address : '',
        preferredLanguage: preferredLanguage === 'ar' ? 'ar' : 'en',
      });
      const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
      res.status(201).json({ token, user });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Registration failed' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const user = await dataStore.authenticateUser(email, password);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
      res.json({ token, user });
    } catch (err) {
      console.error('POST /api/auth/login error:', err);
      res.status(500).json({ error: 'Sign in failed' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const user = await dataStore.getProfileById(req.auth!.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.json({ user });
    } catch {
      res.status(500).json({ error: 'Unable to fetch user session' });
    }
  });

  app.post('/api/auth/sse-ticket', requireAuth, (req: AuthRequest, res: Response) => {
    const ticket = createSseTicket(req.auth!.userId, req.auth!.role);
    res.json({ ticket });
  });

  // -------------------- CUSTOMER PROFILE, WISHLIST, ORDERS & SUPPORT --------------------

  app.put('/api/profile', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const { fullName, phone, governorate, city, address, preferredLanguage } = req.body || {};
      const updated = await dataStore.updateProfile(req.auth!.userId, {
        fullName,
        phone,
        governorate,
        city,
        address,
        preferredLanguage,
      });
      if (!updated) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      res.json({ user: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update profile' });
    }
  });

  app.get('/api/wishlist', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const productIds = await dataStore.getWishlist(req.auth!.userId);
      res.json({ productIds });
    } catch {
      res.status(500).json({ error: 'Failed to fetch wishlist' });
    }
  });

  app.post('/api/wishlist/:productId', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const productIds = await dataStore.addToWishlist(
        req.auth!.userId,
        String(req.params.productId),
      );
      res.json({ productIds });
    } catch {
      res.status(500).json({ error: 'Failed to save wishlist item' });
    }
  });

  app.delete('/api/wishlist/:productId', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const productIds = await dataStore.removeFromWishlist(
        req.auth!.userId,
        String(req.params.productId),
      );
      res.json({ productIds });
    } catch {
      res.status(500).json({ error: 'Failed to remove wishlist item' });
    }
  });

  app.get('/api/orders', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const orders = await dataStore.listOrdersForUser(req.auth!.userId);
      res.json({ orders });
    } catch {
      res.status(500).json({ error: 'Failed to load orders' });
    }
  });

  app.post('/api/orders', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const {
        paymentMethod,
        shippingName,
        shippingPhone,
        shippingGovernorate,
        shippingCity,
        shippingAddress,
        items,
      } = req.body || {};

      if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        res.status(400).json({ error: 'Please select a valid Egyptian payment option.' });
        return;
      }
      if (!shippingName || !shippingPhone || !shippingGovernorate || !shippingAddress) {
        res.status(400).json({ error: 'Please complete all required delivery address fields.' });
        return;
      }
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Order must contain at least one item.' });
        return;
      }

      const order = await dataStore.createOrder({
        userId: req.auth!.userId,
        paymentMethod,
        shippingName: String(shippingName),
        shippingPhone: String(shippingPhone),
        shippingGovernorate: String(shippingGovernorate),
        shippingCity: String(shippingCity || ''),
        shippingAddress: String(shippingAddress),
        items,
      });
      res.status(201).json({ order });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to place order' });
    }
  });

  // Real-time order status updates via SSE (authenticated via short-lived one-time ticket)
  app.get('/api/orders/stream', (req: Request, res: Response) => {
    const ticket = String(req.query.ticket || '');
    const auth = consumeSseTicket(ticket);
    if (!auth) {
      res.status(401).json({ error: 'Invalid stream ticket' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    const onOrderUpdated = (order: Order) => {
      if (auth.role === 'admin' || order.userId === auth.userId) {
        res.write(`event: order-updated\ndata: ${JSON.stringify(order)}\n\n`);
      }
    };

    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25_000);

    storeEvents.on('order-updated', onOrderUpdated);

    req.on('close', () => {
      clearInterval(heartbeat);
      storeEvents.off('order-updated', onOrderUpdated);
    });
  });

  app.get('/api/support', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const tickets = await dataStore.listSupportTickets(req.auth!.userId);
      res.json({ tickets });
    } catch {
      res.status(500).json({ error: 'Failed to load support tickets' });
    }
  });

  app.post('/api/support', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const { subject, message, orderNumber } = req.body || {};
      if (typeof subject !== 'string' || subject.trim().length < 3) {
        res.status(400).json({ error: 'Please enter a subject.' });
        return;
      }
      if (typeof message !== 'string' || message.trim().length < 5) {
        res.status(400).json({ error: 'Please enter your message.' });
        return;
      }
      const ticket = await dataStore.createSupportTicket({
        userId: req.auth!.userId,
        subject,
        message,
        orderNumber: typeof orderNumber === 'string' ? orderNumber : undefined,
      });
      res.status(201).json({ ticket });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to submit support message' });
    }
  });

  app.post('/api/support/:ticketId/reply', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const { message } = req.body || {};
      if (typeof message !== 'string' || message.trim().length < 2) {
        res.status(400).json({ error: 'Reply cannot be empty.' });
        return;
      }
      const profile = await dataStore.getProfileById(req.auth!.userId);
      const ticket = await dataStore.replyToSupportTicket(
        String(req.params.ticketId),
        'customer',
        profile?.fullName || 'Customer',
        message,
        req.auth!.userId,
      );
      if (!ticket) {
        res.status(404).json({ error: 'Ticket not found' });
        return;
      }
      res.json({ ticket });
    } catch (err: any) {
      const status = err?.message === 'Forbidden' ? 403 : 400;
      res.status(status).json({ error: err?.message || 'Unable to send reply' });
    }
  });

  // -------------------- ADMIN ROUTES --------------------

  app.get('/api/admin/analytics', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      const analytics = await dataStore.getAdminAnalytics();
      res.json({ analytics });
    } catch (err) {
      console.error('GET /api/admin/analytics error:', err);
      res.status(500).json({ error: 'Failed to calculate analytics' });
    }
  });

  app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      const customers = await dataStore.listCustomerSummaries();
      res.json({ customers });
    } catch {
      res.status(500).json({ error: 'Failed to load customers' });
    }
  });

  app.post(
    '/api/admin/products/upload',
    requireAuth,
    requireAdmin,
    (req: AuthRequest, res: Response) => {
      upload.single('image')(req, res, async (err: any) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Image upload failed' });
          return;
        }
        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'No image file provided.' });
          return;
        }
        if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
          res.status(400).json({ error: 'File contents do not match a supported image format.' });
          return;
        }
        try {
          const uploaded = await dataStore.saveProductImage({
            buffer: file.buffer,
            mimetype: file.mimetype,
            originalname: file.originalname,
          });
          res.status(201).json(uploaded);
        } catch (uploadErr: any) {
          console.error('Image save error:', uploadErr);
          res.status(500).json({ error: 'Unable to save product image' });
        }
      });
    },
  );

  app.post('/api/admin/products', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const priceEgp = Number(body.priceEgp);
      const stock = Math.max(0, Math.floor(Number(body.stock ?? 0)));
      if (!body.nameEn || !body.category || !body.brand || Number.isNaN(priceEgp) || priceEgp < 0) {
        res.status(400).json({ error: 'Product name, category, brand, and valid EGP price are required.' });
        return;
      }
      const previousPriceEgp =
        body.previousPriceEgp !== undefined &&
        body.previousPriceEgp !== null &&
        body.previousPriceEgp !== ''
          ? Number(body.previousPriceEgp)
          : null;

      const product = await dataStore.createProduct({
        sku: String(body.sku || ''),
        nameEn: String(body.nameEn),
        nameAr: String(body.nameAr || body.nameEn),
        descriptionEn: String(body.descriptionEn || ''),
        descriptionAr: String(body.descriptionAr || body.descriptionEn || ''),
        category: body.category,
        brand: String(body.brand),
        priceEgp,
        previousPriceEgp: previousPriceEgp && !Number.isNaN(previousPriceEgp) ? previousPriceEgp : null,
        stock,
        rating: Number(body.rating ?? 4.8),
        reviewCount: Number(body.reviewCount ?? 0),
        imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : '',
        galleryUrls: Array.isArray(body.galleryUrls) ? body.galleryUrls : [],
        artworkKey: body.artworkKey || 'smartphone',
        variants: Array.isArray(body.variants) ? body.variants : [],
        specifications:
          body.specifications && typeof body.specifications === 'object' ? body.specifications : {},
        warrantyEn: String(body.warrantyEn || '12-Month Local Egypt Warranty'),
        warrantyAr: String(body.warrantyAr || 'ضمان محلي لمدة 12 شهراً في مصر'),
        featured: Boolean(body.featured),
        isDeal: Boolean(body.isDeal),
        isActive: body.isActive !== false,
      });
      res.status(201).json({ product });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to create product' });
    }
  });

  app.put('/api/admin/products/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body || {};
      const updates: Record<string, any> = {};
      if (body.sku !== undefined) updates.sku = String(body.sku);
      if (body.nameEn !== undefined) updates.nameEn = String(body.nameEn);
      if (body.nameAr !== undefined) updates.nameAr = String(body.nameAr);
      if (body.descriptionEn !== undefined) updates.descriptionEn = String(body.descriptionEn);
      if (body.descriptionAr !== undefined) updates.descriptionAr = String(body.descriptionAr);
      if (body.category !== undefined) updates.category = body.category;
      if (body.brand !== undefined) updates.brand = String(body.brand);
      if (body.priceEgp !== undefined) {
        const parsedPrice = Number(body.priceEgp);
        if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
          res.status(400).json({ error: 'Invalid EGP price.' });
          return;
        }
        updates.priceEgp = parsedPrice;
      }
      if (body.previousPriceEgp !== undefined) {
        updates.previousPriceEgp =
          body.previousPriceEgp === null || body.previousPriceEgp === ''
            ? null
            : Number(body.previousPriceEgp);
      }
      if (body.stock !== undefined) {
        updates.stock = Math.max(0, Math.floor(Number(body.stock)));
      }
      if (body.imageUrl !== undefined) updates.imageUrl = String(body.imageUrl);
      if (body.artworkKey !== undefined) updates.artworkKey = body.artworkKey;
      if (body.warrantyEn !== undefined) updates.warrantyEn = String(body.warrantyEn);
      if (body.warrantyAr !== undefined) updates.warrantyAr = String(body.warrantyAr);
      if (body.featured !== undefined) updates.featured = Boolean(body.featured);
      if (body.isDeal !== undefined) updates.isDeal = Boolean(body.isDeal);
      if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
      if (body.specifications && typeof body.specifications === 'object') {
        updates.specifications = body.specifications;
      }

      const product = await dataStore.updateProduct(String(req.params.id), updates);
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      res.json({ product });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to update product' });
    }
  });

  app.delete('/api/admin/products/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const ok = await dataStore.deleteProduct(String(req.params.id));
      if (!ok) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete product' });
    }
  });

  app.get('/api/admin/orders', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      const orders = await dataStore.listAllOrders();
      res.json({ orders });
    } catch {
      res.status(500).json({ error: 'Failed to load orders' });
    }
  });

  app.patch(
    '/api/admin/orders/:id/status',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const { status, note, location } = req.body || {};
        if (!VALID_ORDER_STATUSES.includes(status)) {
          res.status(400).json({ error: 'Invalid order status.' });
          return;
        }
        const order = await dataStore.updateOrderStatus(
          String(req.params.id),
          status,
          typeof note === 'string' ? note : undefined,
          typeof location === 'string' ? location : undefined,
        );
        if (!order) {
          res.status(404).json({ error: 'Order not found' });
          return;
        }
        res.json({ order });
      } catch (err: any) {
        res.status(400).json({ error: err?.message || 'Unable to update order status' });
      }
    },
  );

  app.get('/api/admin/support', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      const tickets = await dataStore.listSupportTickets();
      res.json({ tickets });
    } catch {
      res.status(500).json({ error: 'Failed to load support tickets' });
    }
  });

  app.post(
    '/api/admin/support/:ticketId/reply',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const { message } = req.body || {};
        if (typeof message !== 'string' || message.trim().length < 2) {
          res.status(400).json({ error: 'Reply cannot be empty.' });
          return;
        }
        const ticket = await dataStore.replyToSupportTicket(
          String(req.params.ticketId),
          'admin',
          'TECHZONE Support',
          message,
          req.auth!.userId,
        );
        if (!ticket) {
          res.status(404).json({ error: 'Ticket not found' });
          return;
        }
        res.json({ ticket });
      } catch (err: any) {
        res.status(400).json({ error: err?.message || 'Unable to send reply' });
      }
    },
  );

  app.patch(
    '/api/admin/support/:ticketId/status',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const { status } = req.body || {};
        if (status !== 'open' && status !== 'replied' && status !== 'resolved') {
          res.status(400).json({ error: 'Invalid ticket status.' });
          return;
        }
        const ticket = await dataStore.updateSupportTicketStatus(
          String(req.params.ticketId),
          status,
        );
        if (!ticket) {
          res.status(404).json({ error: 'Ticket not found' });
          return;
        }
        res.json({ ticket });
      } catch {
        res.status(500).json({ error: 'Unable to update ticket status' });
      }
    },
  );

  const httpServer = http.createServer(app);

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TECHZONE Egypt server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TECHZONE server:', err);
  process.exit(1);
});
