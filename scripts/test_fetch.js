require('dotenv').config({ path: '.env.local' });
const { adminDb } = require('./src/lib/firebase/admin');

async function testFetch() {
  const email = 'sreeharit86@gmail.com'; // Use the email we found earlier
  try {
    const userEmailSnapshot = await adminDb.collection('orders')
      .where('userEmail', '==', email)
      .get();
      
    const shippingEmailSnapshot = await adminDb.collection('orders')
      .where('shipping.email', '==', email)
      .get();

    const ordersMap = new Map();

    if (!userEmailSnapshot.empty) {
      userEmailSnapshot.docs.forEach(doc => {
        ordersMap.set(doc.id, { id: doc.id, ...doc.data() });
      });
    }

    if (!shippingEmailSnapshot.empty) {
      shippingEmailSnapshot.docs.forEach(doc => {
        if (!ordersMap.has(doc.id)) {
          ordersMap.set(doc.id, { id: doc.id, ...doc.data() });
        }
      });
    }

    const orders = Array.from(ordersMap.values()).map(order => {
      const serializedOrder = { ...order };
      if (serializedOrder.createdAt && typeof serializedOrder.createdAt.toDate === 'function') {
        serializedOrder.createdAt = serializedOrder.createdAt.toDate().toISOString();
      } else if (serializedOrder.createdAt && serializedOrder.createdAt.seconds) {
        serializedOrder.createdAt = new Date(serializedOrder.createdAt.seconds * 1000).toISOString();
      } else if (serializedOrder.createdAt instanceof Date) {
        serializedOrder.createdAt = serializedOrder.createdAt.toISOString();
      }
      return serializedOrder;
    });

    console.log(`Found ${orders.length} orders.`);
    if (orders.length > 0) {
      console.log('Sample serialized order:', JSON.stringify(orders[0], null, 2));
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

testFetch();
