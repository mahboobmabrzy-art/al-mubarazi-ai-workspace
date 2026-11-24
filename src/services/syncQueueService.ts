/**
 * Sync Queue & Offline-First Storage Service
 * يدير طابور المزامنة والتخزين المحلي المزدوج (LocalStorage + IndexedDB) للعمل دون إنترنت
 */

import { syncQueueItem, hasValidAccessToken } from './googleSheetsService';

export interface SyncQueueItem {
  id: string;
  entity:
    | 'invoice'
    | 'receipt'
    | 'branch'
    | 'expense'
    | 'supplier'
    | 'advance'
    | 'staff'
    | 'supply_invoice'
    | 'attendance'
    | 'eod_report'
    | 'bank_deposit'
    | 'sales_return';
  action: 'create' | 'update' | 'delete';
  payload: any;
  timestamp: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  error?: string;
  retryCount: number;
}

const STORAGE_QUEUE_KEY = 'sada_sync_queue_v1';
const DB_NAME = 'SadaOpticsOfflineDB';
const DB_VERSION = 1;
const STORE_NAME = 'sync_queue';

// IndexedDB Helper
function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

class SyncQueueService {
  private queue: SyncQueueItem[] = [];
  private listeners: Array<(queue: SyncQueueItem[]) => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_QUEUE_KEY);
      if (raw) {
        this.queue = JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Failed to parse sync queue from localStorage', e);
      this.queue = [];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_QUEUE_KEY, JSON.stringify(this.queue));
      this.saveToIndexedDB();
      this.notifyListeners();
    } catch (e) {
      console.error('Failed to save sync queue', e);
    }
  }

  private async saveToIndexedDB() {
    try {
      const db = await openDB();
      if (!db) return;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of this.queue) {
        store.put(item);
      }
    } catch (err) {
      console.warn('IndexedDB write error:', err);
    }
  }

  public subscribe(cb: (queue: SyncQueueItem[]) => void): () => void {
    this.listeners.push(cb);
    cb(this.queue);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private notifyListeners() {
    for (const listener of this.listeners) {
      listener(this.queue);
    }
  }

  public getQueue(): SyncQueueItem[] {
    return [...this.queue];
  }

  public getPendingCount(): number {
    return this.queue.filter((item) => item.status === 'pending' || item.status === 'failed').length;
  }

  public enqueue(
    entity: SyncQueueItem['entity'],
    action: SyncQueueItem['action'],
    payload: any
  ): SyncQueueItem {
    const newItem: SyncQueueItem = {
      id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      entity,
      action,
      payload,
      timestamp: new Date().toISOString(),
      status: 'pending',
      retryCount: 0
    };
    this.queue.unshift(newItem);
    this.saveToStorage();
    return newItem;
  }

  public updateStatus(id: string, status: SyncQueueItem['status'], error?: string) {
    const item = this.queue.find((i) => i.id === id);
    if (item) {
      item.status = status;
      if (error) {
        item.error = error;
        item.retryCount += 1;
      }
      this.saveToStorage();
    }
  }

  public remove(id: string) {
    this.queue = this.queue.filter((i) => i.id !== id);
    this.saveToStorage();
  }

  public clearSynced() {
    this.queue = this.queue.filter((i) => i.status !== 'synced');
    this.saveToStorage();
  }

  public clearAll() {
    this.queue = [];
    this.saveToStorage();
  }

  public async processQueue(): Promise<number> {
    if (!hasValidAccessToken()) return 0;
    const pendingItems = this.queue.filter((i) => i.status === 'pending' || i.status === 'failed');
    if (pendingItems.length === 0) return 0;
    let synced = 0;
    for (const item of pendingItems) {
      if (!hasValidAccessToken()) break;
      try {
        const ok = await syncQueueItem(item);
        if (ok) {
          this.updateStatus(item.id, 'synced');
          synced++;
        }
      } catch (err: any) {
        this.updateStatus(item.id, 'failed', err?.message || 'Error syncing');
      }
    }
    return synced;
  }
}

export const syncQueueService = new SyncQueueService();
