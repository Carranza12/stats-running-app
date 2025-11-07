import { Injectable, inject, Injector, runInInjectionContext } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  QueryConstraint,
  DocumentReference,
  Query,
  writeBatch
} from '@angular/fire/firestore';
import {
  Storage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
  UploadResult
} from '@angular/fire/storage';
import { Observable, from, map } from 'rxjs';

export interface FirebaseQueryOptions {
  where?: QueryConstraint[];
  orderBy?: { field: string; direction: 'asc' | 'desc' }[];
  limit?: number;
  startAfter?: any;
}

export interface FirebaseListenerOptions extends FirebaseQueryOptions {
  includeMetadataChanges?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private injector = inject(Injector);

  // ==================== FIRESTORE CRUD OPERATIONS ====================

  /**
   * Create a new document in a collection
   */
  async create<T extends Record<string, any>>(
    collectionName: string,
    data: T
  ): Promise<DocumentReference<T>> {
    return runInInjectionContext(this.injector, async () => {
      const collectionRef = collection(this.firestore, collectionName) as any;
      return addDoc(collectionRef, {
        ...data,
        createdAt: new Date().toISOString()
      });
    });
  }

  /**
   * Read a single document by ID
   */
  async read<T>(
    collectionName: string,
    documentId: string
  ): Promise<T | null> {
    return runInInjectionContext(this.injector, async () => {
      const docRef = doc(this.firestore, collectionName, documentId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as T;
      }
      return null;
    });
  }

  /**
   * Update a document by ID
   */
  async update<T extends Record<string, any>>(
    collectionName: string,
    documentId: string,
    data: Partial<T>
  ): Promise<void> {
    return runInInjectionContext(this.injector, async () => {
      const docRef = doc(this.firestore, collectionName, documentId);
      await updateDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString()
      });
    });
  }

  /**
   * Delete a document by ID
   */
  async delete(
    collectionName: string,
    documentId: string
  ): Promise<void> {
    return runInInjectionContext(this.injector, async () => {
      const docRef = doc(this.firestore, collectionName, documentId);
      await deleteDoc(docRef);
    });
  }

  /**
   * Query documents with advanced options
   */
  async query<T>(
    collectionName: string,
    options: FirebaseQueryOptions = {}
  ): Promise<T[]> {
    return runInInjectionContext(this.injector, async () => {
      const collectionRef = collection(this.firestore, collectionName);
      const constraints: QueryConstraint[] = [];

      // Add where clauses
      if (options.where) {
        constraints.push(...options.where);
      }

      // Add order by clauses
      if (options.orderBy) {
        options.orderBy.forEach(order => {
          constraints.push(orderBy(order.field, order.direction));
        });
      }

      // Add limit
      if (options.limit) {
        constraints.push(limit(options.limit));
      }

      // Add start after
      if (options.startAfter) {
        constraints.push(startAfter(options.startAfter));
      }

      const q = query(collectionRef, ...constraints);
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as T[];
    });
  }

  /**
   * Set up a realtime listener for a collection
   */
  listen<T>(
    collectionName: string,
    options: FirebaseListenerOptions = {}
  ): Observable<T[]> {
    return new Observable<T[]>(subscriber => {
      const unsubscribe = runInInjectionContext(this.injector, () => {
        const collectionRef = collection(this.firestore, collectionName);
        const constraints: QueryConstraint[] = [];

        // Add where clauses
        if (options.where) {
          constraints.push(...options.where);
        }

        // Add order by clauses
        if (options.orderBy) {
          options.orderBy.forEach(order => {
            constraints.push(orderBy(order.field, order.direction));
          });
        }

        // Add limit
        if (options.limit) {
          constraints.push(limit(options.limit));
        }

        // Add start after
        if (options.startAfter) {
          constraints.push(startAfter(options.startAfter));
        }

        const q = query(collectionRef, ...constraints);

        return onSnapshot(q, (querySnapshot) => {
          const data = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as T[];

          subscriber.next(data);
        }, (error) => {
          subscriber.error(error);
        }, () => {
          subscriber.complete();
        });
      });

      // Return cleanup function
      return () => {
        unsubscribe();
      };
    });
  }

  /**
   * Batch operations for multiple writes
   */
  async batch(operations: (() => Promise<any>)[]): Promise<void> {
    return runInInjectionContext(this.injector, async () => {
      const batch = writeBatch(this.firestore);

      for (const operation of operations) {
        await operation();
      }

      await batch.commit();
    });
  }

  // ==================== STORAGE OPERATIONS ====================

  /**
   * Upload a file to Firebase Storage
   */
  async uploadFile(
    path: string,
    file: File | Blob,
    metadata?: any
  ): Promise<UploadResult> {
    return runInInjectionContext(this.injector, async () => {
      const storageRef = ref(this.storage, path);
      return uploadBytes(storageRef, file, metadata);
    });
  }

  /**
   * Get download URL for a file
   */
  async getDownloadURL(path: string): Promise<string> {
    return runInInjectionContext(this.injector, async () => {
      const storageRef = ref(this.storage, path);
      return getDownloadURL(storageRef);
    });
  }

  /**
   * Delete a file from Firebase Storage
   */
  async deleteFile(path: string): Promise<void> {
    return runInInjectionContext(this.injector, async () => {
      const storageRef = ref(this.storage, path);
      await deleteObject(storageRef);
    });
  }

  /**
   * List all files in a directory
   */
  async listFiles(path: string): Promise<any[]> {
    return runInInjectionContext(this.injector, async () => {
      const storageRef = ref(this.storage, path);
      const result = await listAll(storageRef);
      return result.items;
    });
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Generate a unique ID for documents
   */
  generateId(): string {
    return doc(collection(this.firestore, '_')).id;
  }

  /**
   * Get collection reference (for advanced use cases)
   */
  getCollectionRef(collectionName: string) {
    return runInInjectionContext(this.injector, () => collection(this.firestore, collectionName));
  }

  /**
   * Get document reference (for advanced use cases)
   */
  getDocumentRef(collectionName: string, documentId: string) {
    return runInInjectionContext(this.injector, () => doc(this.firestore, collectionName, documentId));
  }

  /**
   * Get storage reference (for advanced use cases)
   */
  getStorageRef(path: string) {
    return ref(this.storage, path);
  }
}