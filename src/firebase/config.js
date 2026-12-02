import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Shares the Firebase project with the matchplay app. 50PTS data lives in its
// own pts_* collections.
const firebaseConfig = {
  apiKey: "AIzaSyCtk1f8PsirhwLp3FKtPWdoSF-dLDSSYxA",
  authDomain: "matchplay-ae9f6.firebaseapp.com",
  projectId: "matchplay-ae9f6",
  storageBucket: "matchplay-ae9f6.firebasestorage.app",
  messagingSenderId: "55809209279",
  appId: "1:55809209279:web:b5bf2d0d4f867a9a76a70a",
};

const app = initializeApp(firebaseConfig);

// Offline-first: everything is cached on the device (IndexedDB) and writes are
// queued while offline, then synced to the server when back online.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
export const auth = getAuth(app);
