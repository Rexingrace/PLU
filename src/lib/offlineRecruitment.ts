type OfflineDraft = {
  id: string;
  userId: string;
  iv: ArrayBuffer;
  ciphertext: ArrayBuffer;
  createdAt: string;
};

export type RecruitmentLeadDraft = {
  requestId: string;
  fullName: string;
  phone: string;
  email: string;
  unitId: string;
  campaignId: string | null;
  consentGiven: true;
  leadSource: string;
};

const DB_NAME = 'plu-private-offline';
const DB_VERSION = 1;

const openDb = (): Promise<IDBDatabase> => new Promise((resolve,reject) => {
  const request = indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys',{keyPath:'userId'});
    if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts',{keyPath:'id'});
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error('Offline storage unavailable'));
});

const getKey = async (db: IDBDatabase,userId: string): Promise<CryptoKey> => {
  const existing = await new Promise<CryptoKey|undefined>((resolve,reject) => {
    const request = db.transaction('keys','readonly').objectStore('keys').get(userId);
    request.onsuccess = () => resolve(request.result?.key as CryptoKey|undefined);
    request.onerror = () => reject(request.error);
  });
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  await new Promise<void>((resolve,reject) => {
    const tx = db.transaction('keys','readwrite');
    tx.objectStore('keys').put({userId,key});
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return key;
};

export const saveEncryptedRecruitmentDraft = async (userId: string,draft: RecruitmentLeadDraft): Promise<void> => {
  if (!crypto?.subtle || !indexedDB) throw new Error('Secure offline storage is not available on this device');
  const db = await openDb();
  try {
    const key = await getKey(db,userId);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(draft));
    const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plaintext);
    const record: OfflineDraft = {id:draft.requestId,userId,iv:iv.buffer,ciphertext,createdAt:new Date().toISOString()};
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction('drafts','readwrite');
      tx.objectStore('drafts').put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
};

export const readEncryptedRecruitmentDrafts = async (userId: string): Promise<RecruitmentLeadDraft[]> => {
  const db = await openDb();
  try {
    const key = await getKey(db,userId);
    const records = await new Promise<OfflineDraft[]>((resolve,reject) => {
      const request = db.transaction('drafts','readonly').objectStore('drafts').getAll();
      request.onsuccess = () => resolve((request.result as OfflineDraft[]).filter((row) => row.userId===userId));
      request.onerror = () => reject(request.error);
    });
    const drafts: RecruitmentLeadDraft[] = [];
    for (const record of records) {
      try {
        const plaintext = await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv)},key,record.ciphertext);
        drafts.push(JSON.parse(new TextDecoder().decode(plaintext)) as RecruitmentLeadDraft);
      } catch {
        // Corrupt or incompatible encrypted drafts are not returned.
      }
    }
    return drafts;
  } finally { db.close(); }
};

export const deleteEncryptedRecruitmentDraft = async (requestId: string): Promise<void> => {
  const db = await openDb();
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction('drafts','readwrite');
      tx.objectStore('drafts').delete(requestId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
};

export const clearEncryptedRecruitmentData = async (userId: string): Promise<void> => {
  const db = await openDb();
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(['keys','drafts'],'readwrite');
      tx.objectStore('keys').delete(userId);
      const request = tx.objectStore('drafts').getAll();
      request.onsuccess = () => {
        (request.result as OfflineDraft[]).filter((row) => row.userId===userId).forEach((row) => tx.objectStore('drafts').delete(row.id));
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
};
