import { create } from 'zustand';
import { apiClient, getStoredSession } from '../services/apiClient';
import {
  addOutboxItem,
  clearCache,
  clearOutbox,
  getOutboxItems,
  removeOutboxItem,
  updateOutboxItem,
} from '../utils/offlineDb';
import { showError, showSuccess } from '../utils/toast';

function isNetworkFailure(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return err?.code === 'NETWORK_ERROR';
}

async function registerBackgroundSync() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    if ('sync' in registration) {
      await registration.sync.register('myspend-outbox-sync');
    }
  } catch {
    // Background Sync API not supported on all browsers (e.g. iOS Safari)
  }
}

export const useOfflineSyncStore = create((set, get) => ({
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isSyncing: false,
  pendingItems: [],
  pendingCount: 0,
  lastSyncedAt: null,
  lastSyncError: null,

  setOnline: (isOnline) => set({ isOnline }),

  refreshOutbox: async () => {
    const activeUserId = getStoredSession()?.user?.id || null;
    const allItems = await getOutboxItems();
    const items = activeUserId
      ? allItems.filter((item) => item.userId === activeUserId)
      : [];
    set({ pendingItems: items, pendingCount: items.length });
    return items;
  },

  clearOfflineData: async () => {
    await Promise.all([clearOutbox(), clearCache()]);
    set({ pendingItems: [], pendingCount: 0, lastSyncError: null, lastSyncedAt: null });
  },

  enqueueMutation: async ({ method, url, payload, label, entityType, tempId = null }) => {
    const activeUserId = getStoredSession()?.user?.id || null;
    if (!activeUserId) {
      return null;
    }
    const upperMethod = String(method || 'POST').toUpperCase();
    const existingItems = (await getOutboxItems()).filter(
      (item) => item.userId === activeUserId
    );

    // If modifying or deleting an item that was created offline and hasn't synced yet,
    // coalesce it directly with the queued POST item.
    if (tempId && String(tempId).startsWith('temp_')) {
      const queuedCreate = existingItems.find(
        (item) => item.tempId === tempId && item.method === 'POST'
      );

      if (queuedCreate) {
        if (upperMethod === 'PATCH' || upperMethod === 'PUT') {
          await updateOutboxItem(queuedCreate.id, {
            payload: { ...(queuedCreate.payload || {}), ...(payload || {}) },
          });
          await get().refreshOutbox();
          await registerBackgroundSync();
          return { coalesced: true, tempId };
        }

        if (upperMethod === 'DELETE') {
          const matching = existingItems.filter((item) => item.tempId === tempId);
          await Promise.all(matching.map((item) => removeOutboxItem(item.id)));
          await get().refreshOutbox();
          return { cancelled: true, tempId };
        }
      }
    }

    const added = await addOutboxItem({
      userId: activeUserId,
      method: upperMethod,
      url,
      payload,
      label: label || 'Offline change',
      entityType: entityType || 'record',
      tempId,
      createdAt: Date.now(),
      retryCount: 0,
    });

    await get().refreshOutbox();
    await registerBackgroundSync();
    return added;
  },

  syncOutbox: async () => {
    const { isSyncing } = get();
    if (isSyncing) return { synced: 0 };
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      set({ isOnline: false });
      return { synced: 0 };
    }

    const activeUserId = getStoredSession()?.user?.id || null;
    if (!activeUserId) {
      set({ pendingItems: [], pendingCount: 0 });
      return { synced: 0 };
    }

    const items = (await getOutboxItems()).filter((item) => item.userId === activeUserId);
    if (items.length === 0) {
      set({ pendingItems: [], pendingCount: 0 });
      return { synced: 0 };
    }

    set({ isSyncing: true, lastSyncError: null });
    let syncedCount = 0;

    for (const item of items) {
      try {
        await apiClient.request({
          method: item.method,
          url: item.url,
          data: item.payload,
          headers: { 'X-Offline-Sync': '1' },
        });
        await removeOutboxItem(item.id);
        syncedCount += 1;
      } catch (err) {
        if (isNetworkFailure(err)) {
          set({
            isSyncing: false,
            isOnline: typeof navigator !== 'undefined' ? navigator.onLine : false,
          });
          await get().refreshOutbox();
          return { synced: syncedCount, stoppedByNetwork: true };
        }

        // Unrecoverable server/validation error: drop this item so it doesn't block the queue
        await removeOutboxItem(item.id);
        const msg = err?.message || `Failed to sync "${item.label}"`;
        set({ lastSyncError: msg });
        showError(`Could not sync "${item.label}": ${msg}`);
      }
    }

    await get().refreshOutbox();
    set({
      isSyncing: false,
      lastSyncedAt: syncedCount > 0 ? Date.now() : get().lastSyncedAt,
    });

    if (syncedCount > 0) {
      showSuccess(
        `Synced ${syncedCount} offline ${syncedCount === 1 ? 'change' : 'changes'} to server`
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('myspend:offline-synced', { detail: { syncedCount } }));
      }
    }

    return { synced: syncedCount };
  },
}));
