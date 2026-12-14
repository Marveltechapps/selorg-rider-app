import {useEffect, useState} from 'react';
import {DeviceEventEmitter} from 'react-native';

/**
 * Bumps whenever the live hub list is re-read (login, resume, or an admin
 * edit pushed over the socket). Screens that pin the hub on a map depend on it
 * so a moved dark store moves on screen without reopening the app.
 */
export function useHubDataVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('hub:updated', () => {
      setVersion(v => v + 1);
    });
    return () => sub.remove();
  }, []);
  return version;
}
