import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
const app = initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore(app);

async function check() {
  const products = await db.collection('products').get();
  console.log('Total products:', products.size);
  
  const users = await db.collection('users').where('role', '==', 'ADMIN').get();
  console.log('Admin users:', users.docs.map(d => d.data().email));
}

check().catch(console.error);
