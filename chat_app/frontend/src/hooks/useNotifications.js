import { useEffect } from 'react';
import { authAPI } from '../services/api';

export function useNotifications(user) {
  useEffect(() => {
    if (!user) return;

    // Firebase messaging setup
    const setupFCM = async () => {
      try {
        const { initializeApp } = await import('firebase/app');
        const { getMessaging, getToken, onMessage } = await import('firebase/messaging');

        const firebaseConfig = {
          apiKey:            process.env.REACT_APP_FIREBASE_API_KEY,
          authDomain:        process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
          projectId:         process.env.REACT_APP_FIREBASE_PROJECT_ID,
          storageBucket:     process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
          appId:             process.env.REACT_APP_FIREBASE_APP_ID,
        };

        const app       = initializeApp(firebaseConfig);
        const messaging = getMessaging(app);

        const token = await getToken(messaging, {
          vapidKey: process.env.REACT_APP_FIREBASE_VAPID_KEY,
        });

        if (token) {
          await authAPI.updateFCMToken({ fcm_token: token });
        }

        // Foreground push messages
        onMessage(messaging, payload => {
          const { title, body } = payload.notification || {};
          if (Notification.permission === 'granted' && title) {
            new Notification(title, { body, icon: '/logo192.png' });
          }
        });
      } catch (err) {
        console.warn('FCM setup failed:', err.message);
      }
    };

    if ('Notification' in window) {
      Notification.requestPermission().then(perm => {
        if (perm === 'granted') setupFCM();
      });
    }
  }, [user]);
}
