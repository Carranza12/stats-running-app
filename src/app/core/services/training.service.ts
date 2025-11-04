import { Injectable, inject, signal, computed, Injector, runInInjectionContext } from '@angular/core';
import {
  Firestore,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  orderBy,
  limit,
  startAfter,
  QueryDocumentSnapshot,
  Unsubscribe
} from '@angular/fire/firestore';
import { BehaviorSubject, Observable, from, map } from 'rxjs';
import { NetworkStatusService } from './network-status.service';

export interface LapData {
  id?: string;
  lapNumber?: number;
  type?: 'carrera' | 'descanso';
  restType?: 'distancia' | 'tiempo';
  distance?: number; // in meters (legacy)
  distanceKm?: number; // in kilometers
  distanceMeters?: number; // in meters
  time?: string; // HH:MM:SS format
  heartRate?: number; // average heart rate for this lap
  pace?: number; // seconds per km
}

export interface Training {
  id?: string;
  title: string;
  type: string;
  cooldown: string;
  warmup: string;
  mainWork: string;
  notes: string;
  effort: number;
  distance: {
    kilometers: number;
    meters: number;
    total: number;
  };
  duration: {
    hours: number;
    minutes: number;
    seconds: number;
    totalMinutes: number;
  };
  date: string;
  time: string;
  createdAt: string;
  photoUrls: string[];
  user_id: string;
  zone?: number; // 1-5 representing training zones (legacy)

  // Heart rate data for zone calculation
  averageHeartRate?: number; // for regular trainings
  warmupHeartRate?: number; // average HR during warmup
  cooldownHeartRate?: number; // average HR during cooldown
  laps?: LapData[]; // for track workouts with per-lap data

  // Additional properties used in components
  totalPace?: string;
  warmupDistance?: number;
  warmupTime?: number;
  cooldownDistance?: number;
  cooldownTime?: number;
}export interface ChartDataPoint {
  label: string;
  value: number;
}

interface CacheEntry {
  data: any;
  timestamp: number;
  userId: string;
}

@Injectable({
  providedIn: 'root'
})
export class TrainingService {
  private firestore = inject(Firestore);
  private networkStatus = inject(NetworkStatusService);
  private injector = inject(Injector);

  // Cache system
  private cache = new Map<string, CacheEntry>();
  private realtimeListeners = new Map<string, Unsubscribe>();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  // BehaviorSubjects for reactive data
  private trainingsSubject = new BehaviorSubject<Training[]>([]);
  private weeklyDataSubject = new BehaviorSubject<ChartDataPoint[]>([]);
  private yearlyDataSubject = new BehaviorSubject<ChartDataPoint[]>([]);

  // Public observables
  trainings$ = this.trainingsSubject.asObservable();
  weeklyData$ = this.weeklyDataSubject.asObservable();
  yearlyData$ = this.yearlyDataSubject.asObservable();

  // Cache management methods
  private getCacheKey(userId: string, type: string, params?: any): string {
    const paramsStr = params ? JSON.stringify(params) : '';
    return `${userId}_${type}_${paramsStr}`;
  }

  private getCachedData<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (entry && Date.now() - entry.timestamp < this.CACHE_DURATION) {
      return entry.data;
    }
    if (entry) {
      this.cache.delete(key); // Remove expired cache
    }
    return null;
  }

  private setCachedData(key: string, data: any, userId: string): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      userId
    });
  }

  private invalidateUserCache(userId: string): void {
    // Remove all cache entries for this user
    for (const [key, entry] of this.cache.entries()) {
      if (entry.userId === userId) {
        this.cache.delete(key);
      }
    }
  }

  private setupRealtimeListener(userId: string, collectionName: string, queryConstraints: any[] = []): void {
    const listenerKey = `${userId}_${collectionName}`;

    // Clean up existing listener
    if (this.realtimeListeners.has(listenerKey)) {
      this.realtimeListeners.get(listenerKey)!();
      this.realtimeListeners.delete(listenerKey);
    }

    // Create new query
    const collectionRef = runInInjectionContext(this.injector, () => collection(this.firestore, collectionName));
    let q = runInInjectionContext(this.injector, () => query(collectionRef, where('user_id', '==', userId), ...queryConstraints));

    // Setup realtime listener
    const unsubscribe = runInInjectionContext(this.injector, () => 
      onSnapshot(q, (snapshot) => {
        // Invalidate cache for this user and collection
        this.invalidateUserCache(userId);

        // Notify subscribers about changes
        this.notifyDataChanges(userId);
      }, (error) => {
        console.error(`❌ Error en listener de ${collectionName}:`, error);
      })
    );

    this.realtimeListeners.set(listenerKey, unsubscribe);
  }

  private notifyDataChanges(userId: string): void {
    // This will trigger re-fetching of data in components
    // Components should subscribe to the BehaviorSubjects to get updates
  }

  // Cleanup method
  cleanup(userId?: string): void {
    if (userId) {
      // Clean up listeners for specific user
      for (const [key, unsubscribe] of this.realtimeListeners.entries()) {
        if (key.startsWith(`${userId}_`)) {
          unsubscribe();
          this.realtimeListeners.delete(key);
        }
      }
      // Clean up cache for user
      this.invalidateUserCache(userId);
    } else {
      // Clean up all listeners and cache
      for (const unsubscribe of this.realtimeListeners.values()) {
        unsubscribe();
      }
      this.realtimeListeners.clear();
      this.cache.clear();
    }
  }

  getWeeklyTrainings(userId: string, startDate: string, endDate: string): Observable<Training[]> {
    const cacheKey = this.getCacheKey(userId, 'weekly_trainings', { startDate, endDate });
    const cachedData = this.getCachedData<Training[]>(cacheKey);

    // If offline, always return cached data if available
    if (!this.networkStatus.isOnline) {
      if (cachedData) {
        return from(Promise.resolve(cachedData));
      } else {
        // Return empty array if no cache and offline
        return from(Promise.resolve([]));
      }
    }

    // Online behavior - check cache first
    if (cachedData) {
      return from(Promise.resolve(cachedData));
    }

    const trainingsRef = runInInjectionContext(this.injector, () => collection(this.firestore, 'trainings'));
    const q = runInInjectionContext(this.injector, () => query(
      trainingsRef,
      where('user_id', '==', userId),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    ));

    // Setup realtime listener for this query
    this.setupRealtimeListener(userId, 'trainings', [
      runInInjectionContext(this.injector, () => where('date', '>=', startDate)),
      runInInjectionContext(this.injector, () => where('date', '<=', endDate))
    ]);

    return from(
      runInInjectionContext(this.injector, () => getDocs(q)).then(snapshot => {
        const trainings = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Training));

        // Cache the results
        this.setCachedData(cacheKey, trainings, userId);

        return trainings;
      })
    );
  }

  getLast12WeeksTrainings(userId: string): Observable<ChartDataPoint[]> {
    const cacheKey = this.getCacheKey(userId, 'yearly_trainings');
    const cachedData = this.getCachedData<ChartDataPoint[]>(cacheKey);

    // If offline, always return cached data if available
    if (!this.networkStatus.isOnline) {
      if (cachedData) {
        return from(Promise.resolve(cachedData));
      } else {
        // Return empty array if no cache and offline
        return from(Promise.resolve([]));
      }
    }

    // Online behavior - check cache first
    if (cachedData) {
      return from(Promise.resolve(cachedData));
    }

    const weeks: { startDate: string; endDate: string }[] = [];
    const now = new Date();
    // Asumir zona CDMX, usar fecha local
    const dayOfWeek = now.getDay();
    const currentMonday = new Date(now);
    currentMonday.setDate(now.getDate() - dayOfWeek + 1);

    // Generate last 12 weeks (from 11 weeks ago to current)
    for (let i = 11; i >= 0; i--) {
      const monday = new Date(currentMonday);
      monday.setDate(currentMonday.getDate() - (i * 7));
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };
      weeks.push({
        startDate: formatDate(monday),
        endDate: formatDate(sunday),
      });
    }

    // Setup realtime listener for trainings collection
    this.setupRealtimeListener(userId, 'trainings');

    // Fetch trainings for each week and sum distances
    const weekPromises = weeks.map((week, index) => {
      const trainingsRef = runInInjectionContext(this.injector, () => collection(this.firestore, 'trainings'));
      const q = runInInjectionContext(this.injector, () => query(
        trainingsRef,
        where('user_id', '==', userId),
        where('date', '>=', week.startDate),
        where('date', '<=', week.endDate)
      ));
      return runInInjectionContext(this.injector, () => getDocs(q)).then(snapshot => {
        const trainings = snapshot.docs.map(doc => {
          const data = doc.data() as Training;
          // Adjust date from UTC to CDMX (UTC+6 to advance)
          const trainingDate = new Date(data.date + 'T00:00:00Z');
          trainingDate.setHours(trainingDate.getHours() + 6);
          const adjustedDate = trainingDate.toISOString().split('T')[0];
          return { ...data, date: adjustedDate };
        });
        const totalKm = trainings.reduce((sum, t) => sum + (t.distance?.total || 0), 0);
        return {
          label: `Sem ${12 - index}`, // Sem 1 (oldest) to Sem 12 (current)
          value: Math.round(totalKm * 100) / 100,
        };
      });
    });

    return from(
      Promise.all(weekPromises).then(data => {
        // Cache the results
        this.setCachedData(cacheKey, data, userId);
        return data;
      })
    );
  }

  // New method for getting paginated trainings (for training history)
  getUserTrainingsPaginated(
    userId: string,
    limitCount: number = 10,
    startAfterDoc?: QueryDocumentSnapshot
  ): Observable<{ trainings: Training[], hasMore: boolean, lastDoc?: QueryDocumentSnapshot }> {
    const cacheKey = this.getCacheKey(userId, 'paginated_trainings', { limitCount, startAfter: startAfterDoc?.id });
    const cachedData = this.getCachedData<any>(cacheKey);

    // If offline, always return cached data if available
    if (!this.networkStatus.isOnline) {
      if (cachedData) {
        return from(Promise.resolve(cachedData));
      } else {
        // Return empty result if no cache and offline
        return from(Promise.resolve({
          trainings: [],
          hasMore: false
        }));
      }
    }

    // Online behavior - check cache first
    if (cachedData) {
      return from(Promise.resolve(cachedData));
    }

    const trainingsRef = runInInjectionContext(this.injector, () => collection(this.firestore, 'trainings'));
    let q = runInInjectionContext(this.injector, () => query(
      trainingsRef,
      where('user_id', '==', userId),
      orderBy('date', 'desc'),
      limit(limitCount)
    ));

    if (startAfterDoc) {
      q = runInInjectionContext(this.injector, () => query(q, startAfter(startAfterDoc)));
    }

    // Setup realtime listener for trainings collection
    this.setupRealtimeListener(userId, 'trainings');

    return from(
      runInInjectionContext(this.injector, () => getDocs(q)).then(snapshot => {
        const trainings = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Training));

        const result = {
          trainings,
          hasMore: snapshot.docs.length === limitCount,
          lastDoc: snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : undefined
        };

        // Cache the results
        this.setCachedData(cacheKey, result, userId);

        return result;
      })
    );
  }

  // Method to manually invalidate cache (useful after creating/updating trainings)
  invalidateCache(userId: string, type?: string): void {
    if (type) {
      // Invalidate specific type
      for (const [key, entry] of this.cache.entries()) {
        if (entry.userId === userId && key.includes(`_${type}_`)) {
          this.cache.delete(key);
        }
      }
    } else {
      // Invalidate all cache for user
      this.invalidateUserCache(userId);
    }
  }

  // Method to get cache statistics
  getCacheStats(): { size: number, entries: string[] } {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    };
  }
}
