const ACT_KEY = 'stepwalk_activated_v1';
const ADMIN_KEY = 'stepwalk_admin_phone_v1';
const DEVICE_KEY = 'stepwalk_device_id_v1';

export function getDeviceId(): string {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (!storage) return '';
  try {
    let id = storage.getItem(DEVICE_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));
      storage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

function getStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage;
  } catch {
    return null;
  }
}

export function isActivated(): boolean {
  if (typeof window === 'undefined') return true; // SSR: don't gate
  const storage = getStorage();
  if (!storage) return false;
  try {
    return storage.getItem(ACT_KEY) === '1';
  } catch (error) {
    console.error('[gate-client] Failed to read activation status:', error);
    return false;
  }
}

export function setActivated(v: boolean): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    v ? storage.setItem(ACT_KEY, '1') : storage.removeItem(ACT_KEY);
  } catch (error) {
    console.error('[gate-client] Failed to set activation status:', error);
  }
}

export function getAdminPhone(): string {
  if (typeof window === 'undefined') return '';
  const storage = getStorage();
  if (!storage) return '';
  try {
    return storage.getItem(ADMIN_KEY) || '';
  } catch (error) {
    console.error('[gate-client] Failed to read admin phone:', error);
    return '';
  }
}

export function setAdminPhone(p: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    p ? storage.setItem(ADMIN_KEY, p) : storage.removeItem(ADMIN_KEY);
  } catch (error) {
    console.error('[gate-client] Failed to set admin phone:', error);
  }
}
