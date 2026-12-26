const DATABASE_NAME = 'plu-pprms-private-media';
const DATABASE_VERSION = 1;
const STORE_NAME = 'files';

export const MEMBER_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_FILE_MAX_BYTES = 10 * 1024 * 1024;

export interface StoredMedia {
  id: string;
  blob: Blob;
  mimeType: string;
  createdAt: string;
}

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Private local file storage is not available in this browser.'));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open private file storage.'));
  });

const readBytes = async (file: File, length: number): Promise<Uint8Array> =>
  new Uint8Array(await file.slice(0, length).arrayBuffer());

const detectMimeType = async (file: File): Promise<string> => {
  const bytes = await readBytes(file, 12);
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-') return 'application/pdf';
  throw new Error('Unsupported or invalid file content. Choose a valid JPEG, PNG, WebP, or PDF file.');
};

export const validateMediaFile = async (
  file: File,
  options: { maxBytes: number; allowPdf?: boolean }
): Promise<string> => {
  if (file.size === 0) throw new Error('The selected file is empty.');
  if (file.size > options.maxBytes) {
    throw new Error(`File is too large. Maximum allowed size is ${Math.floor(options.maxBytes / (1024 * 1024))} MB.`);
  }

  const mimeType = await detectMimeType(file);
  if (mimeType === 'application/pdf') {
    if (!options.allowPdf) throw new Error('PDF is not supported for member photographs.');
    return mimeType;
  }

  const dimensions =
    typeof createImageBitmap === 'function'
      ? await createImageBitmap(file).then((bitmap) => {
          const result = { width: bitmap.width, height: bitmap.height };
          bitmap.close();
          return result;
        })
      : await new Promise<{ width: number; height: number }>((resolve, reject) => {
          const objectUrl = URL.createObjectURL(file);
          const image = new Image();
          image.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve({ width: image.naturalWidth, height: image.naturalHeight });
          };
          image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('The selected image is malformed or cannot be decoded.'));
          };
          image.src = objectUrl;
        }).catch(() => {
          throw new Error('The selected image is malformed or cannot be decoded.');
        });
  if (
    dimensions.width <= 0 ||
    dimensions.height <= 0 ||
    dimensions.width > 20000 ||
    dimensions.height > 20000 ||
    dimensions.width * dimensions.height > 40000000
  ) {
    throw new Error('Image dimensions are invalid or exceed the supported limit.');
  }

  return mimeType;
};

const createStorageId = (): string =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
        byte.toString(16).padStart(2, '0')
      ).join('');

export const storePrivateMedia = async (
  file: File,
  mimeType: string,
  id = createStorageId()
): Promise<string> => {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put({
        id,
        blob: file.slice(0, file.size, mimeType),
        mimeType,
        createdAt: new Date().toISOString(),
      } satisfies StoredMedia);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Unable to save the selected file.'));
      transaction.onabort = () => reject(transaction.error || new Error('File storage was interrupted.'));
    });
    return id;
  } finally {
    database.close();
  }
};

export const getPrivateMedia = async (id: string): Promise<StoredMedia | null> => {
  const database = await openDatabase();
  try {
    return await new Promise<StoredMedia | null>((resolve, reject) => {
      const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve((request.result as StoredMedia | undefined) || null);
      request.onerror = () => reject(request.error || new Error('Unable to read the stored file.'));
    });
  } finally {
    database.close();
  }
};

export const deletePrivateMedia = async (id: string): Promise<void> => {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Unable to remove the stored file.'));
      transaction.onabort = () => reject(transaction.error || new Error('File removal was interrupted.'));
    });
  } finally {
    database.close();
  }
};

export const formatFileSize = (size: number): string =>
  size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} KB`
    : `${(size / (1024 * 1024)).toFixed(1)} MB`;

export const checksumFile = async (file: File): Promise<string> => {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure checksum calculation is not available. Open the app through its local HTTPS/localhost URL.');
  }
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const createUploadId = createStorageId;
