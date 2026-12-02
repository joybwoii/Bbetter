'use server';

import { adminDb, adminStorage } from '../firebase/admin';
import { revalidatePath } from 'next/cache';
import { verifyAdmin } from './auth';
import { sendEmail, generateOrderStatusUpdateEmailHtml } from '../email';
import { Product, Order, UserProfile, Category, Review } from '@/types';

export async function getDashboardStats() {
  try {
    // Fetch products and orders in parallel
    const [allProductsSnap, allOrdersSnap, allUsersSnap] = await Promise.all([
      adminDb.collection('products').get(),
      adminDb.collection('orders').get(),
      adminDb.collection('users').get(),
    ]);

    // Calculate real low-stock count (stock <= 5 for active products)
    let lowStockItems = 0;
    allProductsSnap.docs.forEach(doc => {
      const data = doc.data();
      if (data.isActive !== false && typeof data.stock === 'number' && data.stock <= 5) {
        lowStockItems++;
      }
    });

    // Process orders
    const allOrders = allOrdersSnap.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt && typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate().toISOString()
          : data.createdAt
      } as Order;
    });

    // Sort all orders by date desc
    allOrders.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    });

    let totalSales = 0;
    let activeOrders = 0;

    allOrders.forEach((order) => {
      const normalizedStatus = (order.status || '').toUpperCase();
      if (normalizedStatus !== 'CANCELLED') {
        totalSales += order.total || 0;
      }
      if (['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(normalizedStatus)) {
        activeOrders++;
      }
    });

    const recentOrders = allOrders.slice(0, 5);

    // Recent users — derived from the single users fetch
    let recentUsers = allUsersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
    recentUsers.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    });
    recentUsers = recentUsers.slice(0, 5);

    return {
      totalSales,
      activeOrders,
      totalCustomers: allUsersSnap.size,
      totalProducts: allProductsSnap.size,
      lowStockItems,
      recentOrders,
      recentUsers,
    };
  } catch (error) {
    console.error("getDashboardStats error:", error);
    return {
      totalSales: 0,
      activeOrders: 0,
      totalCustomers: 0,
      totalProducts: 0,
      lowStockItems: 0,
      recentOrders: [],
      recentUsers: [],
    };
  }
}

export async function getProducts(): Promise<Product[]> {
  try {
    const snap = await adminDb.collection('products').get();
    const products = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
    return products;
  } catch (error: any) {
    console.error('ADMIN getProducts ERROR:', error);
    return [];
  }
}

export async function getUsers(): Promise<UserProfile[]> {
  try {
    const snap = await adminDb.collection('users').get();
    const users = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
    return users;
  } catch (error) {
    console.error('ADMIN getUsers ERROR:', error);
    return [];
  }
}

async function processImage(imageString: string): Promise<string> {
  if (!imageString || !imageString.startsWith('data:image/')) return imageString;

  try {
    const matches = imageString.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return imageString;
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');
    
    const extension = mimeType.split('/')[1] || 'jpg';
    const filename = `products/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${extension}`;
    
    const bucket = adminStorage.bucket();
    const file = bucket.file(filename);
    
    await file.save(buffer, {
      metadata: { contentType: mimeType },
      public: true,
    });
    
    return `https://storage.googleapis.com/${bucket.name}/${filename}`;
  } catch (err) {
    console.error('Error uploading image to storage:', err);
    return imageString;
  }
}

export async function createProduct(data: Partial<Product>) {
  try {
    await verifyAdmin();
    if (data.image) {
      data.image = await processImage(data.image);
    }

    const docRef = await adminDb.collection('products').add({
      ...data,
      isActive: true,
      createdAt: new Date().toISOString()
    });
    
    revalidatePath('/');
    if (data.category) {
      revalidatePath(`/category/${data.category}`);
    }
    revalidatePath('/admin/products');
    
    return { success: true, id: docRef.id };
  } catch (error: unknown) {
    console.error('Error creating product:', error);
    return { error: error instanceof Error ? error.message : 'Failed to create product' };
  }
}

export async function updateProduct(id: string, data: Partial<Product>) {
  try {
    await verifyAdmin();
    if (data.image) {
      data.image = await processImage(data.image);
    }

    await adminDb.collection('products').doc(id).update({
      ...data,
      updatedAt: new Date().toISOString()
    });
    
    revalidatePath('/');
    if (data.category) {
      revalidatePath(`/category/${data.category}`);
    }
    revalidatePath(`/product/${id}`);
    revalidatePath('/admin/products');
    
    return { success: true };
  } catch (error: unknown) {
    console.error('Error updating product:', error);
    return { error: error instanceof Error ? error.message : 'Failed to update product' };
  }
}

export async function deleteProduct(id: string) {
  try {
    await verifyAdmin();
    const doc = await adminDb.collection('products').doc(id).get();
    const data = doc.data();
    
    await adminDb.collection('products').doc(id).delete();
    
    revalidatePath('/');
    if (data && data.category) {
      revalidatePath(`/category/${data.category}`);
    }
    revalidatePath(`/product/${id}`);
    revalidatePath('/admin/products');
    
    return { success: true };
  } catch (error: unknown) {
    console.error('Error deleting product:', error);
    return { error: error instanceof Error ? error.message : 'Failed to delete product' };
  }
}

export async function toggleProductStatus(id: string, currentStatus: boolean) {
  try {
    await verifyAdmin();
    const doc = await adminDb.collection('products').doc(id).get();
    const data = doc.data();

    await adminDb.collection('products').doc(id).update({
      isActive: !currentStatus,
      updatedAt: new Date().toISOString()
    });

    revalidatePath('/');
    if (data && data.category) {
      revalidatePath(`/category/${data.category}`);
    }
    revalidatePath(`/product/${id}`);
    revalidatePath('/admin/products');

    return { success: true };
  } catch (error: unknown) {
    console.error('Error toggling product status:', error);
    return { error: error instanceof Error ? error.message : 'Failed to toggle status' };
  }
}

export async function createCategory(data: Partial<Category>) {
  try {
    await verifyAdmin();
    const id = data.id || (data.name ? data.name.toLowerCase().replace(/\s+/g, '-') : '');
    await adminDb.collection('categories').doc(id).set({
      ...data,
      id,
      createdAt: new Date().toISOString()
    });
    
    revalidatePath('/', 'layout');
    
    return { success: true, id };
  } catch (error: unknown) {
    console.error('Error creating category:', error);
    return { error: error instanceof Error ? error.message : 'Failed to create category' };
  }
}

export async function updateCategory(id: string, data: Partial<Category>) {
  try {
    await verifyAdmin();
    await adminDb.collection('categories').doc(id).update(data);
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (error: unknown) {
    console.error('Error updating category:', error);
    return { error: error instanceof Error ? error.message : 'Failed to update category' };
  }
}

export async function deleteCategory(id: string) {
  try {
    await verifyAdmin();
    // Cannot delete if there are products in it
    const productsSnap = await adminDb.collection('products').where('category', '==', id).get();
    if (!productsSnap.empty) {
      return { error: 'Cannot delete category that has products attached' };
    }
    
    await adminDb.collection('categories').doc(id).delete();
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (error: unknown) {
    console.error('Error deleting category:', error);
    return { error: error instanceof Error ? error.message : 'Failed to delete category' };
  }
}

export async function getOrders(): Promise<Order[]> {
  try {
    const snap = await adminDb.collection('orders').get();
    const orders = snap.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt && typeof data.createdAt.toDate === 'function' 
          ? data.createdAt.toDate().toISOString() 
          : data.createdAt 
      } as Order;
    });
    orders.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    });
    return orders;
  } catch (error) {
    console.error('ADMIN getOrders ERROR:', error);
    return [];
  }
}

export async function getOrderById(id: string): Promise<Order | null> {
  try {
    const doc = await adminDb.collection('orders').doc(id).get();
    if (!doc.exists) {
      return null;
    }
    const data = doc.data() || {};
    return { 
      id: doc.id, 
      ...data,
      createdAt: data.createdAt && typeof data.createdAt.toDate === 'function'
        ? data.createdAt.toDate().toISOString()
        : data.createdAt
    } as Order;
  } catch (error) {
    console.error('ADMIN getOrderById ERROR:', error);
    return null;
  }
}

export async function updateOrderStatus(id: string, status: string) {
  try {
    await verifyAdmin();
    const docRef = adminDb.collection('orders').doc(id);
    await docRef.update({
      status,
      updatedAt: new Date().toISOString()
    });

    const doc = await docRef.get();
    if (doc.exists) {
      const order = { id: doc.id, ...doc.data() } as Order;
      if (order.shipping?.email) {
        await sendEmail(
          order.shipping.email,
          `Order Status Update: ${status}`,
          generateOrderStatusUpdateEmailHtml(order, status)
        );
      }
    }

    return { success: true };
  } catch (error: unknown) {
    console.error('Error updating order status:', error);
    return { error: error instanceof Error ? error.message : 'Failed to update status' };
  }
}

export async function getSettings() {
  try {
    const doc = await adminDb.collection('settings').doc('store').get();
    if (doc.exists) return doc.data();
    return {
      storeName: 'Bbetter',
      supportEmail: 'support@bbetter.com',
      description: 'Premium problem-solving products for home and lifestyle.',
      currency: 'INR',
      gateway: 'razorpay'
    };
  } catch (error) {
    console.error('ADMIN getSettings ERROR:', error);
    return {
      storeName: 'Bbetter',
      supportEmail: 'support@bbetter.com',
      description: 'Premium problem-solving products for home and lifestyle.',
      currency: 'INR',
      gateway: 'razorpay'
    };
  }
}

export async function saveSettings(data: Record<string, unknown>) {
  try {
    await verifyAdmin();
    await adminDb.collection('settings').doc('store').set({
      ...data,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return { success: true };
  } catch (error: unknown) {
    console.error('Error saving settings:', error);
    return { error: error instanceof Error ? error.message : 'Failed to save settings' };
  }
}

export async function addReviewToProduct(productId: string, reviewData: { rating: string, description: string, image?: string }) {
  try {
    await verifyAdmin();
    const docRef = adminDb.collection('products').doc(productId);
    const doc = await docRef.get();
    
    if (!doc.exists) {
      return { error: 'Product not found' };
    }

    const data = doc.data();
    const reviewsList = data?.reviewsList || [];
    
    const newReview = {
      id: Math.random().toString(36).substring(2, 9),
      productId,
      customerName: 'Store Admin',
      title: 'Featured Review',
      rating: parseFloat(reviewData.rating),
      description: reviewData.description,
      image: reviewData.image || null,
      status: 'approved',
      verifiedPurchase: false,
      createdAt: new Date().toISOString()
    };

    reviewsList.push(newReview);
    
    const approvedReviews = reviewsList.filter((r: { status?: string }) => !r.status || r.status === 'approved');
    const totalReviews = approvedReviews.length;
    const avgRating = totalReviews > 0
      ? approvedReviews.reduce((acc: number, curr: { rating: number }) => acc + curr.rating, 0) / totalReviews
      : 0;

    await docRef.update({
      reviewsList,
      reviews: totalReviews,
      rating: Math.round(avgRating * 10) / 10
    });

    revalidatePath('/');
    revalidatePath('/shop');
    if (data?.category) {
      revalidatePath(`/category/${data.category}`);
    }
    revalidatePath(`/product/${productId}`);
    revalidatePath('/admin/products');
    revalidatePath('/admin/reviews');

    return { success: true };
  } catch (error: unknown) {
    console.error('Error adding review:', error);
    return { error: error instanceof Error ? error.message : 'Failed to add review' };
  }
}

export async function moderateReview(productId: string, reviewId: string, status: 'approved' | 'rejected') {
  try {
    await verifyAdmin();
    const docRef = adminDb.collection('products').doc(productId);
    const doc = await docRef.get();
    if (!doc.exists) {
      return { error: 'Product not found' };
    }

    const data = doc.data() || {};
    const reviewsList: Review[] = Array.isArray(data.reviewsList) ? data.reviewsList : [];
    const updatedList: Review[] = reviewsList.map((r) =>
      r.id === reviewId ? { ...r, status } : r
    );

    const approvedReviews = updatedList.filter((r) => !r.status || r.status === 'approved');
    const totalReviews = approvedReviews.length;
    const avgRating = totalReviews > 0
      ? approvedReviews.reduce((acc: number, curr: Review) => acc + Number(curr.rating || 0), 0) / totalReviews
      : 0;

    await docRef.update({
      reviewsList: updatedList,
      reviews: totalReviews,
      rating: totalReviews > 0 ? Math.round(avgRating * 10) / 10 : 0,
    });

    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath(`/product/${productId}`);
    revalidatePath('/admin/reviews');
    return { success: true };
  } catch (error: unknown) {
    console.error('Error moderating review:', error);
    return { error: error instanceof Error ? error.message : 'Failed to moderate review' };
  }
}

const SAMPLE_NAMES = [
  'Aarav S.', 'Ananya M.', 'Rohan K.', 'Priya V.', 'Vikram R.',
  'Sneha P.', 'Kabir N.', 'Meera T.', 'Aditya G.', 'Ishita D.',
  'Siddharth B.', 'Neha J.', 'Karan M.', 'Divya C.', 'Arjun L.'
];

const SAMPLE_TITLES = [
  'Long-lasting & pleasant',
  'Great value for everyday wear',
  'Fresh and clean fragrance',
  'Nice packaging and scent',
  'Impressive longevity',
  'Perfect for daily office wear',
  'Gift-worthy bottle & aroma',
];

const SAMPLE_DESCRIPTIONS = [
  'The fragrance lasts well through the workday without feeling overpowering.',
  'Clean, well-balanced scent and neat packaging. Happy with the purchase.',
  'Bought this as a gift and the presentation as well as the scent were appreciated.',
  'Starts fresh and settles into a warm, comfortable dry-down.',
  'Good projection for the first few hours and stays subtle on clothes all day.',
];

export async function addBulkDummyReviews(productId: string, count: number, minRating = 4, maxRating = 5) {
  try {
    await verifyAdmin();
    const safeCount = Math.min(25, Math.max(1, Math.floor(Number(count) || 1)));
    const minR = Math.min(5, Math.max(1, Math.floor(Number(minRating) || 4)));
    const maxR = Math.min(5, Math.max(minR, Math.floor(Number(maxRating) || 5)));

    const docRef = adminDb.collection('products').doc(productId);
    const doc = await docRef.get();
    if (!doc.exists) {
      return { error: 'Product not found' };
    }

    const data = doc.data() || {};
    const existingList: Review[] = Array.isArray(data.reviewsList) ? data.reviewsList : [];
    const generated: (Review & { isSample?: boolean })[] = [];

    for (let i = 0; i < safeCount; i++) {
      const rating = minR + Math.floor(Math.random() * (maxR - minR + 1));
      const daysAgo = Math.floor(Math.random() * 45);
      generated.push({
        id: `sample_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        productId,
        customerName: `${SAMPLE_NAMES[(i + Math.floor(Math.random() * SAMPLE_NAMES.length)) % SAMPLE_NAMES.length]} (Sample)`,
        title: SAMPLE_TITLES[i % SAMPLE_TITLES.length],
        rating,
        description: SAMPLE_DESCRIPTIONS[i % SAMPLE_DESCRIPTIONS.length],
        status: 'approved',
        verifiedPurchase: false,
        isSample: true,
        createdAt: new Date(Date.now() - daysAgo * 86400000).toISOString(),
      });
    }

    const updatedList = [...existingList, ...generated];
    const approvedReviews = updatedList.filter((r) => !r.status || r.status === 'approved');
    const totalReviews = approvedReviews.length;
    const avgRating = totalReviews > 0
      ? approvedReviews.reduce((acc: number, curr: Review) => acc + Number(curr.rating || 0), 0) / totalReviews
      : 0;

    await docRef.update({
      reviewsList: updatedList,
      reviews: totalReviews,
      rating: totalReviews > 0 ? Math.round(avgRating * 10) / 10 : 0,
    });

    revalidatePath('/');
    revalidatePath('/shop');
    if (data?.category) revalidatePath(`/category/${data.category}`);
    revalidatePath(`/product/${productId}`);
    revalidatePath('/admin/products');
    revalidatePath('/admin/reviews');

    return { success: true, added: safeCount };
  } catch (error: unknown) {
    console.error('Error generating bulk dummy reviews:', error);
    return { error: error instanceof Error ? error.message : 'Failed to generate dummy reviews' };
  }
}

export async function clearSampleReviews(productId: string) {
  try {
    await verifyAdmin();
    const docRef = adminDb.collection('products').doc(productId);
    const doc = await docRef.get();
    if (!doc.exists) {
      return { error: 'Product not found' };
    }

    const data = doc.data() || {};
    const existingList = Array.isArray(data.reviewsList) ? data.reviewsList : [];
    const filteredList = existingList.filter((r: Review & { isSample?: boolean }) => !r.isSample && !String(r.id || '').startsWith('sample_'));

    const approvedReviews = filteredList.filter((r: Review) => !r.status || r.status === 'approved');
    const totalReviews = approvedReviews.length;
    const avgRating = totalReviews > 0
      ? approvedReviews.reduce((acc: number, curr: Review) => acc + Number(curr.rating || 0), 0) / totalReviews
      : 0;

    await docRef.update({
      reviewsList: filteredList,
      reviews: totalReviews,
      rating: totalReviews > 0 ? Math.round(avgRating * 10) / 10 : 0,
    });

    revalidatePath('/');
    revalidatePath('/shop');
    if (data?.category) revalidatePath(`/category/${data.category}`);
    revalidatePath(`/product/${productId}`);
    revalidatePath('/admin/products');
    revalidatePath('/admin/reviews');

    return { success: true };
  } catch (error: unknown) {
    console.error('Error clearing sample reviews:', error);
    return { error: error instanceof Error ? error.message : 'Failed to clear sample reviews' };
  }
}
