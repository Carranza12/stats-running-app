import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { RegisterComponent } from './register/register';
import { DashboardComponent } from './dashboard/dashboard';
import { TrainingHistoryComponent } from './training-history/training-history';
import { authGuard } from './guards/auth.guard';
import { Stats } from './stats/stats';
import { ProfileComponent } from './profile/profile';
import { OfflineComponent } from './offline/offline';

export const routes: Routes = [
    { path: 'login', component: LoginComponent },
    { path: 'register', component: RegisterComponent },
    {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [authGuard]
    },
    {
        path: 'training-history',
        component: TrainingHistoryComponent,
        canActivate: [authGuard]
    },
     {
        path: 'my-stats',
        component: Stats,
        canActivate: [authGuard]
    },
    {
        path: 'mi-perfil',
        component: ProfileComponent,
        canActivate: [authGuard]
    },
    { path: 'offline', component: OfflineComponent },
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' }
];
