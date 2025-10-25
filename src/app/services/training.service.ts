import { Injectable, inject } from '@angular/core';
import { Firestore, collection, query, where, getDocs } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';

export interface LapData {
  lapNumber: number;
  distance: number; // in meters
  time: string; // HH:MM:SS format
  heartRate?: number; // average heart rate for this lap
  pace?: number; // seconds per km
}

export interface Training {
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
}

export interface ChartDataPoint {
  label: string;
  value: number;
}

@Injectable({
  providedIn: 'root'
})
export class TrainingService {
  private firestore = inject(Firestore);

  getWeeklyTrainings(userId: string, startDate: string, endDate: string): Observable<Training[]> {
    const trainingsRef = collection(this.firestore, 'trainings');
    const q = query(
      trainingsRef,
      where('user_id', '==', userId),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );

    return from(
      getDocs(q).then(snapshot => {
        return snapshot.docs.map(doc => doc.data() as Training);
      })
    );
  }

  getLast12WeeksTrainings(userId: string): Observable<ChartDataPoint[]> {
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

    // Fetch trainings for each week and sum distances
    const weekPromises = weeks.map((week, index) => {
      const q = query(
        collection(this.firestore, 'trainings'),
        where('user_id', '==', userId),
        where('date', '>=', week.startDate),
        where('date', '<=', week.endDate)
      );
      return getDocs(q).then(snapshot => {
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

    return from(Promise.all(weekPromises));
  }
}
