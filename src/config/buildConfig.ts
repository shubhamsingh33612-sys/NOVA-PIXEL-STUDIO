/**
 * Compile-time distribution channel flag.
 * - false (default): Regular web app & sideload APK build (keeps APK Download Center enabled).
 * - true (VITE_PLAY_STORE_BUILD=true): Google Play Store AAB build
 *   (excludes external APK downloading/manifest code from the bundle).
 */
export const IS_PLAY_STORE_BUILD: boolean =
  typeof __PLAY_STORE_BUILD__ !== 'undefined' && __PLAY_STORE_BUILD__ === true;
