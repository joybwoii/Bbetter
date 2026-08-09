'use server';
import { adminDb } from '../firebase/admin';
import { Product, Category, Order } from '@/types';
import { unstable_cache } from 'next/cache';


export const getProducts = unstable_cache(
  async (category?: string): Promise<Product[]> => {
    try {
      const snapshot = await adminDb.collection('products').get();
      
      if (snapshot.empty) {
        return [];
      }

      let products = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Product[];

      products = products.filter(p => p.isActive !== false);

      if (category) {
        products = products.filter(p => p.category === category);
      }

      return products;
    } catch (error) {
      console.error("Firestore getProducts error:", error);
      return [];
    }
  },
  ['products'],
  { revalidate: 60, tags: ['products'] }
);


export async function getProductById(id: string): Promise<Product | null> {
  try {
    const doc = await adminDb.collection('products').doc(id).get();
    if (doc.exists) {
      const productData = doc.data();
      
      const reviewsSnapshot = await adminDb.collection('products').doc(id).collection('reviews').orderBy('createdAt', 'desc').get();
      const reviewsList = reviewsSnapshot.docs.map(reviewDoc => ({
        id: reviewDoc.id,
        ...reviewDoc.data()
      }));

      return {
        id: doc.id,
        ...productData,
        reviewsList
      } as Product;
    }
    
    return null;
  } catch (error) {
    console.error("Firestore getProductById error:", error);
    return null;
  }
}

export const getCategories = unstable_cache(
  async (): Promise<Category[]> => {
    try {
      const snapshot = await adminDb.collection('categories').get();
      
      if (snapshot.empty) {
        const defaultCategories = [
          { id: 'men', name: 'Men', description: 'Exclusive fragrances for Men' },
          { id: 'women', name: 'Women', description: 'Elegant perfumes for Women' }
        ];
        
        const batch = adminDb.batch();
        defaultCategories.forEach(cat => {
          const ref = adminDb.collection('categories').doc(cat.id);
          batch.set(ref, {
            ...cat,
            createdAt: new Date().toISOString()
          });
        });
        await batch.commit();
        
        return defaultCategories as Category[];
      }

      let categories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Category[];

      categories = categories.filter(c => ['men', 'women'].includes(c.id.toLowerCase() || ''));

      if (categories.length === 0) {
        return [
          { id: 'men', name: 'Men', description: 'Exclusive fragrances for Men' },
          { id: 'women', name: 'Women', description: 'Elegant perfumes for Women' }
        ] as Category[];
      }

      return categories;
    } catch (error: unknown) {
      console.error("Firestore getCategories error:", error);
      return [
        { id: 'men', name: 'Men', description: 'Exclusive fragrances for Men' },
        { id: 'women', name: 'Women', description: 'Elegant perfumes for Women' }
      ] as Category[];
    }
  },
  ['categories'],
  { revalidate: 300, tags: ['categories'] }
);


export async function getPublicOrderById(orderId: string, email: string): Promise<Order | null> {
  try {
    const doc = await adminDb.collection('orders').doc(orderId).get();
    if (!doc.exists) return null;
    
    const data = doc.data() as Partial<Order>;
    if (data?.shipping?.email !== email) {
      return null;
    }
    
    const order = {
      id: doc.id,
      ...data
    } as Order;

    if (order.createdAt && typeof (order.createdAt as any).toDate === 'function') {
      order.createdAt = (order.createdAt as any).toDate().toISOString();
    } else if (order.createdAt && (order.createdAt as any).seconds) {
      order.createdAt = new Date((order.createdAt as any).seconds * 1000).toISOString();
    } else if ((order.createdAt as any) instanceof Date) {
      order.createdAt = (order.createdAt as any).toISOString();
    }

    return order;
  } catch (error) {
    console.error("Firestore getPublicOrderById error:", error);
    return null;
  }
}

export async function getUserOrdersByEmail(email: string): Promise<Order[]> {
  try {
    const userEmailSnapshot = await adminDb.collection('orders')
      .where('userEmail', '==', email)
      .get();
      
    const shippingEmailSnapshot = await adminDb.collection('orders')
      .where('shipping.email', '==', email)
      .get();

    const ordersMap = new Map<string, Order>();

    if (!userEmailSnapshot.empty) {
      userEmailSnapshot.docs.forEach(doc => {
        ordersMap.set(doc.id, { id: doc.id, ...doc.data() } as Order);
      });
    }

    if (!shippingEmailSnapshot.empty) {
      shippingEmailSnapshot.docs.forEach(doc => {
        if (!ordersMap.has(doc.id)) {
          ordersMap.set(doc.id, { id: doc.id, ...doc.data() } as Order);
        }
      });
    }

    const orders = Array.from(ordersMap.values()).map(order => {
      const serializedOrder = { ...order };
      if (serializedOrder.createdAt && typeof (serializedOrder.createdAt as any).toDate === 'function') {
        serializedOrder.createdAt = (serializedOrder.createdAt as any).toDate().toISOString();
      } else if (serializedOrder.createdAt && (serializedOrder.createdAt as any).seconds) {
        serializedOrder.createdAt = new Date((serializedOrder.createdAt as any).seconds * 1000).toISOString();
      } else if ((serializedOrder.createdAt as any) instanceof Date) {
        serializedOrder.createdAt = (serializedOrder.createdAt as any).toISOString();
      }
      return serializedOrder;
    });

    orders.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime() || 0;
      const timeB = new Date(b.createdAt || 0).getTime() || 0;
      return timeB - timeA;
    });

    return orders;
  } catch (error) {
    console.error("Firestore getUserOrdersByEmail error:", error);
    return [];
  }
}
