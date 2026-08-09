require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY 
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY) 
  : undefined;

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

const db = admin.firestore();

async function checkOrders() {
  const snapshot = await db.collection('orders').get();
  console.log(`Found ${snapshot.size} orders`);
  snapshot.forEach(doc => {
    const data = doc.data();
    console.log(`Order ${doc.id}:`);
    console.log(` - userEmail: ${data.userEmail}`);
    console.log(` - shipping.email: ${data.shipping?.email}`);
    console.log(` - status: ${data.status}`);
  });
}

checkOrders().catch(console.error);
