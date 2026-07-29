import { openDB } from 'idb';

const DATABASE_NAME = 'distributed-uploads-db';
const DATABASE_VERSION = 1;

export const dbPromise = openDB(DATABASE_NAME, DATABASE_VERSION, {
  upgrade(db) {
    // Generate object tracking datastore using uploadId string keys [cite: 31]
    if (!db.objectStoreNames.contains('uploads')) {
      db.createObjectStore('uploads', { keyPath: 'uploadId' });
    }
  },
});

// Helper interactions managers [cite: 33, 35, 39]
export const saveUploadLocalSession = async (sessionData) => {
  const db = await dbPromise;
  return db.put('uploads', sessionData); // 
};

export const getAllLocalSessions = async () => {
  const db = await dbPromise;
  return db.getAll('uploads'); // 
};

export const deleteLocalSession = async (uploadId) => {
  const db = await dbPromise;
  return db.delete('uploads', uploadId); // [cite: 39]
};