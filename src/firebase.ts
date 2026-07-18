/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  writeBatch,
  Firestore
} from 'firebase/firestore';

// Safely retrieve Firebase configuration keys from client-side environment
const metaEnv = (import.meta as any).env || {};

const firebaseConfig = {
  apiKey: metaEnv.VITE_FIREBASE_API_KEY,
  authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: metaEnv.VITE_FIREBASE_PROJECT_ID,
  storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: metaEnv.VITE_FIREBASE_APP_ID
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let isConfigured = false;

// Check if all essential Firebase configuration keys are supplied
if (
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.authDomain
) {
  try {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApp();
    }
    db = getFirestore(app);
    isConfigured = true;
    console.log('Firebase initialized successfully with project ID:', firebaseConfig.projectId);
  } catch (error) {
    console.error('Firebase initialization failed:', error);
  }
} else {
  console.log('Firebase is not yet configured. Local fallback database (localStorage) is active.');
}

export { db };

/**
 * Returns whether Firebase central cloud database is successfully configured and active
 */
export function isFirebaseActive(): boolean {
  return isConfigured && db !== null;
}

/**
 * Get active Firebase project identifier
 */
export function getFirebaseProjectId(): string {
  return firebaseConfig.projectId || '';
}

/**
 * Sync a single document to Firebase Firestore
 */
export async function syncDocToCloud(collectionName: string, docId: string, docData: any): Promise<boolean> {
  if (!isFirebaseActive() || !db) return false;
  try {
    // Avoid storing undefined properties which Firestore rejects
    const sanitizedData = JSON.parse(JSON.stringify(docData));
    await setDoc(doc(db, collectionName, docId), sanitizedData);
    return true;
  } catch (error) {
    console.error(`Error syncing document to cloud [${collectionName}/${docId}]:`, error);
    return false;
  }
}

/**
 * Delete a single document from Firebase Firestore
 */
export async function deleteDocFromCloud(collectionName: string, docId: string): Promise<boolean> {
  if (!isFirebaseActive() || !db) return false;
  try {
    await deleteDoc(doc(db, collectionName, docId));
    return true;
  } catch (error) {
    console.error(`Error deleting document from cloud [${collectionName}/${docId}]:`, error);
    return false;
  }
}

/**
 * Push all local database tables to Firestore collections
 */
export async function pushAllLocalDataToCloud(collectionsData: { [key: string]: any[] }): Promise<{ success: boolean; syncedCount: number; error?: string }> {
  if (!isFirebaseActive() || !db) {
    return { success: false, syncedCount: 0, error: 'Firebase is not initialized or configured.' };
  }

  try {
    let count = 0;
    for (const [colName, items] of Object.entries(collectionsData)) {
      if (!Array.isArray(items)) continue;
      
      // Batch writes are limited to 500 operations in Firestore
      const chunks: any[][] = [];
      for (let i = 0; i < items.length; i += 400) {
        chunks.push(items.slice(i, i + 400));
      }

      for (const chunk of chunks) {
        const batch = writeBatch(db);
        chunk.forEach((item) => {
          if (!item || !item.id) return;
          const sanitizedItem = JSON.parse(JSON.stringify(item));
          const docRef = doc(db as Firestore, colName, String(item.id));
          batch.set(docRef, sanitizedItem);
          count++;
        });
        await batch.commit();
      }
    }
    return { success: true, syncedCount: count };
  } catch (error: any) {
    console.error('Error pushing all data to Firestore:', error);
    return { success: false, syncedCount: 0, error: error.message || String(error) };
  }
}

/**
 * Pull all data from central Firestore database collections and save locally
 */
export async function pullAllCloudDataToLocal(): Promise<{ success: boolean; data?: { [key: string]: any[] }; error?: string }> {
  if (!isFirebaseActive() || !db) {
    return { success: false, error: 'Firebase is not initialized or configured.' };
  }

  const collectionsToPull = [
    'sms_users',
    'sms_students',
    'sms_teachers',
    'sms_parents',
    'sms_classes',
    'sms_attendance',
    'sms_exams',
    'sms_results',
    'sms_certificates',
    'sms_events',
    'sms_announcements',
    'sms_courses'
  ];

  try {
    const pulledData: { [key: string]: any[] } = {};
    for (const colName of collectionsToPull) {
      const querySnapshot = await getDocs(collection(db, colName));
      const items: any[] = [];
      querySnapshot.forEach((docSnap) => {
        items.push(docSnap.data());
      });
      pulledData[colName] = items;
    }
    
    // settings is a special single object collection or document
    try {
      const settingsSnap = await getDocs(collection(db, 'sms_settings'));
      if (!settingsSnap.empty) {
        // Just take first one
        pulledData['sms_settings'] = [settingsSnap.docs[0].data()];
      }
    } catch (e) {
      console.warn('Could not pull settings doc:', e);
    }

    return { success: true, data: pulledData };
  } catch (error: any) {
    console.error('Error pulling central database from Firestore:', error);
    return { success: false, error: error.message || String(error) };
  }
}
