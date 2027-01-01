import { Capacitor, registerPlugin } from "@capacitor/core";
import { useSyncExternalStore } from "react";

type Location = { latitude: number; longitude: number; accuracy: number; time: number };

// Lives in the Android app only. In a browser it is never called.
const Background = registerPlugin<{
  addWatcher(options: object, callback: (location?: Location, error?: { code?: string }) => void): Promise<string>;
  removeWatcher(options: { id: string }): Promise<void>;
}>("BackgroundGeolocation");

/** True inside the installed Android app. */
export const useNative = () =>
  useSyncExternalStore(() => () => {}, () => Capacitor.isNativePlatform(), () => false);

export type Reading = { lat: number; lon: number; accuracy: number; time: number };

/** Follows the phone's position until the returned function is called. */
export function watchLocation(onReading: (r: Reading) => void, onBlocked: () => void) {
  if (Capacitor.isNativePlatform()) {
    // The notification is what lets Android keep tracking with the screen locked.
    const watcher = Background.addWatcher(
      { backgroundTitle: "BUCKMe is tracking your run", backgroundMessage: "Pause or finish the run to stop.", requestPermissions: true, stale: false },
      (l, error) => {
        if (error?.code === "NOT_AUTHORIZED") onBlocked();
        if (l) onReading({ lat: l.latitude, lon: l.longitude, accuracy: l.accuracy, time: l.time });
      },
    );
    return () => void watcher.then((id) => Background.removeWatcher({ id }));
  }

  if (!("geolocation" in navigator)) return () => {};
  const id = navigator.geolocation.watchPosition(
    ({ coords, timestamp }) => onReading({ lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy, time: timestamp }),
    (error) => error.code === error.PERMISSION_DENIED && onBlocked(),
    { enableHighAccuracy: true, maximumAge: 0 },
  );
  return () => navigator.geolocation.clearWatch(id);
}
