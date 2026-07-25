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
  onSnapshot,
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
const activeSyncWrites = new Set<string>();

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

/**
 * Set up real-time snapshot listeners for all main collections.
 * If Firebase is configured and active, this will use Firestore.
 * If Firebase is not configured (default), it automatically uses the full-stack Express
 * real-time sync center via Server-Sent Events (SSE) to sync all devices out of the box!
 */
export function setupRealTimeSyncListeners(onSyncEvent?: (collectionName: string) => void): () => void {
  // --- FALLBACK TO LOCAL EXPRESS CENTRAL SYNC (ON BY DEFAULT) ---
  if (!isFirebaseActive()) {
    console.log('Firebase is not configured. Setting up standard Express real-time sync (On by default)...');
    
    let isStopped = false;
    let eventSource: EventSource | null = null;
    let reconnectTimeout: any = null;

    const collectionsToSync = [
      'sms_users', 'sms_students', 'sms_teachers', 'sms_parents', 'sms_classes',
      'sms_attendance', 'sms_exams', 'sms_results', 'sms_certificates',
      'sms_events', 'sms_announcements', 'sms_courses', 'sms_logs', 'sms_settings'
    ];

    // Fetch single collection and overwrite local state with the server's version
    const fetchAndSaveCollection = async (colName: string) => {
      try {
        const res = await fetch(`/api/sync/get?col=${colName}`);
        if (!res.ok) return;
        const data = await res.json();
        
        const currentLocal = localStorage.getItem(colName);
        let newLocalStr = '';
        if (colName === 'sms_settings') {
          if (!data || (Array.isArray(data) && data.length === 0)) return;
          const settingsObj = Array.isArray(data) ? data[0] : data;
          newLocalStr = JSON.stringify(settingsObj);
        } else {
          newLocalStr = JSON.stringify(data || []);
        }

        if (currentLocal !== newLocalStr) {
          localStorage.setItem(colName, newLocalStr);
          window.dispatchEvent(new CustomEvent('sms-db-sync', { detail: { collectionName: colName } }));
          if (onSyncEvent) onSyncEvent(colName);
        }
      } catch (e) {
        console.warn(`Error fetching synced collection ${colName}:`, e);
      }
    };

    // Initialize full sync from server and align local database with central database
    const syncAllOnConnect = async () => {
      try {
        const res = await fetch('/api/sync/get-all');
        if (!res.ok) return;
        const serverDb = await res.json();
        
        const serverHasData = Object.keys(serverDb).some(k => {
          const val = serverDb[k];
          return Array.isArray(val) ? val.length > 0 : !!val;
        });

        if (!serverHasData) {
          // Server is empty! Let's upload all local tables to seed it
          console.log('Central sync server is empty. Seeding with local database data...');
          const localPayload: { [key: string]: any } = {};
          collectionsToSync.forEach(key => {
            const raw = localStorage.getItem(key);
            if (raw) {
              try {
                localPayload[key] = JSON.parse(raw);
              } catch (err) {}
            }
          });

          await fetch('/api/sync/initialize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullData: localPayload })
          });
        } else {
          // Server has data! Replicate server data to local storage
          console.log('Retrieved central database. Syncing local storage tables...');
          collectionsToSync.forEach(key => {
            if (serverDb[key] !== undefined) {
              let newLocalStr = '';
              if (key === 'sms_settings') {
                const settingsObj = Array.isArray(serverDb[key]) ? serverDb[key][0] : serverDb[key];
                newLocalStr = JSON.stringify(settingsObj || {});
              } else {
                newLocalStr = JSON.stringify(serverDb[key] || []);
              }

              const currentLocal = localStorage.getItem(key);
              if (currentLocal !== newLocalStr) {
                localStorage.setItem(key, newLocalStr);
                window.dispatchEvent(new CustomEvent('sms-db-sync', { detail: { collectionName: key } }));
              }
            }
          });
          if (onSyncEvent) onSyncEvent('all');
        }
      } catch (e) {
        console.warn('Error during initial Express sync fetch:', e);
      }
    };

    const connectSSE = () => {
      if (isStopped) return;
      
      console.log('Opening connection to real-time sync stream...');
      eventSource = new EventSource('/api/sync/events');

      eventSource.onopen = () => {
        console.log('Successfully connected to Express real-time sync stream!');
        syncAllOnConnect();
      };

      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed && parsed.colName) {
            console.log(`Received real-time update event for collection: ${parsed.colName}`);
            if (parsed.colName === 'all') {
              syncAllOnConnect();
            } else {
              fetchAndSaveCollection(parsed.colName);
            }
          }
        } catch (e) {
          console.error('Failed parsing real-time sync event data:', e);
        }
      };

      eventSource.onerror = (err) => {
        console.warn('Real-time sync stream disconnected. Reconnecting in 5 seconds...', err);
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }
        if (!isStopped) {
          clearTimeout(reconnectTimeout);
          reconnectTimeout = setTimeout(connectSSE, 5000);
        }
      };
    };

    connectSSE();

    // Immediate sync when window is focused
    const handleFocus = () => {
      if (!isStopped) {
        console.log('Window focused: triggering immediate real-time sync...');
        syncAllOnConnect();
      }
    };
    window.addEventListener('focus', handleFocus);

    // Backup polling every 3 seconds in case SSE drops, is buffered, or is blocked
    const pollingInterval = setInterval(() => {
      if (!isStopped) {
        console.log('Running periodic backup database sync check...');
        syncAllOnConnect();
      }
    }, 3000);

    return () => {
      isStopped = true;
      clearTimeout(reconnectTimeout);
      clearInterval(pollingInterval);
      window.removeEventListener('focus', handleFocus);
      if (eventSource) {
        eventSource.close();
      }
      console.log('Unsubscribed from standard Express real-time sync.');
    };
  }

  // --- FIREBASE ACTIVE PATH (IF CONFIGURED) ---
  const collectionsToSync = [
    { name: 'sms_users', localKey: 'sms_users' },
    { name: 'sms_students', localKey: 'sms_students' },
    { name: 'sms_teachers', localKey: 'sms_teachers' },
    { name: 'sms_parents', localKey: 'sms_parents' },
    { name: 'sms_classes', localKey: 'sms_classes' },
    { name: 'sms_attendance', localKey: 'sms_attendance' },
    { name: 'sms_exams', localKey: 'sms_exams' },
    { name: 'sms_results', localKey: 'sms_results' },
    { name: 'sms_certificates', localKey: 'sms_certificates' },
    { name: 'sms_events', localKey: 'sms_events' },
    { name: 'sms_announcements', localKey: 'sms_announcements' },
    { name: 'sms_courses', localKey: 'sms_courses' },
    { name: 'sms_logs', localKey: 'sms_logs' }
  ];

  let isStopped = false;
  const unsubscribes: (() => void)[] = [];

  const registerSnapshots = () => {
    if (isStopped) return;
    collectionsToSync.forEach(({ name, localKey }) => {
      try {
        const q = collection(db as Firestore, name);
        const unsub = onSnapshot(q, (snapshot) => {
          if (activeSyncWrites.has(name)) {
            return;
          }
          const items: any[] = [];
          snapshot.forEach((docSnap) => {
            items.push(docSnap.data());
          });

          // Safe JSON string comparison to avoid triggering redundant re-renders
          const currentLocal = localStorage.getItem(localKey);
          const newLocalStr = JSON.stringify(items);
          if (currentLocal !== newLocalStr) {
            localStorage.setItem(localKey, newLocalStr);
            // Dispatch custom browser window event to trigger re-renders in listening components
            window.dispatchEvent(new CustomEvent('sms-db-sync', { detail: { collectionName: name } }));
            if (onSyncEvent) onSyncEvent(name);
          }
        }, (error) => {
          console.error(`Error in real-time snapshot listener for ${name}:`, error);
        });
        unsubscribes.push(unsub);
      } catch (e) {
        console.error(`Failed to register snapshot for ${name}:`, e);
      }
    });

    // Settings single document real-time sync
    try {
      const settingsDocRef = doc(db as Firestore, 'sms_settings', 'app_config');
      const unsubSettings = onSnapshot(settingsDocRef, (docSnap) => {
        if (activeSyncWrites.has('sms_settings')) {
          return;
        }
        if (docSnap.exists()) {
          const settingsData = docSnap.data();
          const currentLocal = localStorage.getItem('sms_settings');
          const newLocalStr = JSON.stringify(settingsData);
          if (currentLocal !== newLocalStr) {
            localStorage.setItem('sms_settings', newLocalStr);
            window.dispatchEvent(new CustomEvent('sms-db-sync', { detail: { collectionName: 'sms_settings' } }));
            if (onSyncEvent) onSyncEvent('sms_settings');
          }
        }
      }, (error) => {
        console.error('Error in real-time snapshot for sms_settings:', error);
      });
      unsubscribes.push(unsubSettings);
    } catch (e) {
      console.error('Failed to register settings snapshot:', e);
    }

    console.log('Firebase real-time sync listeners are active on all collections.');
  };

  // Perform safe initial sync: Seeding or Mirroring
  getDocs(collection(db as Firestore, 'sms_users')).then(async (userSnapshot) => {
    if (isStopped) return;
    if (userSnapshot.empty) {
      console.log('Central Firestore database is empty. Seeding Firestore with current local data...');
      
      const collectionsToSeed = [
        'sms_users', 'sms_students', 'sms_teachers', 'sms_parents', 'sms_classes',
        'sms_attendance', 'sms_exams', 'sms_results', 'sms_certificates',
        'sms_events', 'sms_announcements', 'sms_courses', 'sms_logs'
      ];
      
      const seedPayload: { [key: string]: any[] } = {};
      collectionsToSeed.forEach(key => {
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            seedPayload[key] = JSON.parse(raw);
          } catch (err) {}
        }
      });
      
      // Seed settings
      const settingsRaw = localStorage.getItem('sms_settings');
      if (settingsRaw) {
        try {
          const settingsObj = JSON.parse(settingsRaw);
          await setDoc(doc(db as Firestore, 'sms_settings', 'app_config'), settingsObj);
        } catch (e) {
          console.warn('Failed to seed settings to Firestore:', e);
        }
      }
      
      await pushAllLocalDataToCloud(seedPayload);
      console.log('Firestore database seeding completed successfully!');
    } else {
      console.log('Central Firestore database already has data. Pulling initial cloud data to local...');
      const pullResult = await pullAllCloudDataToLocal();
      if (pullResult.success && pullResult.data && !isStopped) {
        Object.entries(pullResult.data).forEach(([key, items]) => {
          let newLocalStr = '';
          if (key === 'sms_settings') {
            const settingsObj = Array.isArray(items) ? items[0] : items;
            newLocalStr = JSON.stringify(settingsObj || {});
          } else {
            newLocalStr = JSON.stringify(items || []);
          }
          localStorage.setItem(key, newLocalStr);
          window.dispatchEvent(new CustomEvent('sms-db-sync', { detail: { collectionName: key } }));
        });
        if (onSyncEvent) onSyncEvent('all');
      }
    }
    
    // Start real-time updates after initial checks are finished
    if (!isStopped) {
      registerSnapshots();
    }
  }).catch((err) => {
    console.error('Error during Firestore initial seeding check:', err);
    if (!isStopped) {
      registerSnapshots();
    }
  });

  return () => {
    isStopped = true;
    console.log('Unsubscribing from all Firebase real-time sync listeners.');
    unsubscribes.forEach((unsub) => unsub());
  };
}

/**
 * Automatically syncs local changes to central Firestore (if configured)
 * and our Express database server (active by default).
 */
export async function syncSingleCollection(colName: string, data: any): Promise<void> {
  // 1. If Firebase is active, sync to Firestore
  if (isFirebaseActive() && db) {
    try {
      activeSyncWrites.add(colName);
      if (Array.isArray(data)) {
        // Find existing documents in Firestore to identify which ones to delete (e.g. deleted items)
        const querySnapshot = await getDocs(collection(db, colName));
        const currentCloudIds = new Set<string>();
        querySnapshot.forEach((docSnap) => {
          currentCloudIds.add(docSnap.id);
        });

        const newIds = new Set(data.filter(item => item && item.id).map(item => String(item.id)));

        // Delete items from cloud that are no longer in local data
        for (const cloudId of currentCloudIds) {
          if (!newIds.has(cloudId)) {
            await deleteDocFromCloud(colName, cloudId);
          }
        }

        // Add or update current items
        for (const item of data) {
          if (item && item.id) {
            await syncDocToCloud(colName, String(item.id), item);
          }
        }
      } else if (data) {
        // Object, like settings
        await syncDocToCloud(colName, 'app_config', data);
      }
    } catch (e) {
      console.error('Firebase array sync error:', e);
    } finally {
      // Delay releasing the lock slightly to allow Firestore local snapshot write notifications to bypass
      setTimeout(() => {
        activeSyncWrites.delete(colName);
      }, 1000);
    }
  }

  // 2. We always push to our built-in Express server-side database (active by default!)
  try {
    const sanitizedData = JSON.parse(JSON.stringify(data));
    await fetch('/api/sync/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colName, data: sanitizedData })
    });
    
    // Dispatch local custom event so other components/views in this tab update immediately
    window.dispatchEvent(new CustomEvent('sms-db-sync', { detail: { collectionName: colName } }));
  } catch (e) {
    console.warn('Failed to sync changes to Express backend:', e);
  }
}

