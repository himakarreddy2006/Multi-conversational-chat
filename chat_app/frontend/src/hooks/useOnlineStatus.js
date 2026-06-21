import { useEffect } from 'react';
import { authAPI } from '../services/api';

export function useOnlineStatus(user) {
  useEffect(() => {
    if (!user) return;

    const setOnline = () => authAPI.updateStatus({ status: 'online'  }).catch(() => {});
    const setIdle   = () => authAPI.updateStatus({ status: 'idle'    }).catch(() => {});

    let idleTimer = null;
    const IDLE_MS = 5 * 60 * 1000; // 5 min

    const resetIdle = () => {
      clearTimeout(idleTimer);
      if (document.visibilityState === 'visible') {
        setOnline();
        idleTimer = setTimeout(setIdle, IDLE_MS);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') resetIdle();
      else setIdle();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('mousemove', resetIdle);
    document.addEventListener('keydown',   resetIdle);

    resetIdle();

    return () => {
      clearTimeout(idleTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('mousemove', resetIdle);
      document.removeEventListener('keydown',   resetIdle);
    };
  }, [user?.id]);
}
