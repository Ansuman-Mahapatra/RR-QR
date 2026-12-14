export function generateShareCode(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return (100000 + (arr[0] % 900000)).toString();
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export interface TransferRecord {
  code: string;
  url: string;
  type: 'link' | 'image' | 'file' | 'gallery' | 'multifile';
  title?: string;
  createdAt: number;
}

const STORAGE_KEY = 'rr_transfers_list';

function normalizeRecord(raw: unknown): TransferRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const code = String(obj.code || obj.pin || '').trim();
  const url = String(obj.url || '').trim();
  if (!code || !url) return null;
  const typeVal = obj.type;
  const validType: TransferRecord['type'] =
    typeVal === 'image' || typeVal === 'file' || typeVal === 'gallery' || typeVal === 'multifile'
      ? typeVal
      : 'link';
  return {
    code,
    url,
    type: validType,
    title: typeof obj.title === 'string' ? obj.title : undefined,
    createdAt: Number(obj.createdAt) || Date.now(),
  };
}

export async function saveTransferRecord(record: TransferRecord): Promise<void> {
  // 1. Save locally for instant same-device lookup and offline resilience
  try {
    const rawList: unknown[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const existing = Array.isArray(rawList)
      ? rawList.map(normalizeRecord).filter((r): r is TransferRecord => r !== null)
      : [];
    const filtered = existing.filter(t => t.code !== record.code);
    const updated = [record, ...filtered].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save transfer record locally:', err);
  }

  // 2. Sync to serverless endpoint for cross-device 6-digit code lookup
  try {
    await fetch('/api/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
  } catch {
    // Silent fallback when running Vite locally without Vercel serverless functions
  }
}

export function getLocalTransferByCode(code: string): TransferRecord | null {
  try {
    const cleanCode = code.trim();
    const rawList: unknown[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(rawList)) return null;
    const existing = rawList.map(normalizeRecord).filter((r): r is TransferRecord => r !== null);
    return existing.find(t => t.code === cleanCode) || null;
  } catch {
    return null;
  }
}

export async function getTransferByCode(code: string): Promise<TransferRecord | null> {
  const cleanCode = code.trim();
  if (!cleanCode) return null;

  // Check local device cache first
  const localMatch = getLocalTransferByCode(cleanCode);
  if (localMatch) {
    return localMatch;
  }

  // Query backend for transfers created on another device
  try {
    const res = await fetch(`/api/transfers?code=${encodeURIComponent(cleanCode)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { record?: unknown };
    return normalizeRecord(data?.record);
  } catch {
    return null;
  }
}

export function getAllTransfers(): TransferRecord[] {
  try {
    const rawList: unknown[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(rawList)) return [];
    return rawList.map(normalizeRecord).filter((r): r is TransferRecord => r !== null);
  } catch {
    return [];
  }
}
