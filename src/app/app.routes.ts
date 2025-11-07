import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { RegisterComponent } from './register/register';
import { DashboardComponent } from './dashboard/dashboard';
import { TrainingHistoryComponent } from './training-history/training-history';
import { authGuard } from './core/guards/auth.guard';
import { PageHeaderGuard } from './core/guards/page-header.guard';
import { Stats } from './stats/stats';
import { ProfileComponent } from './profile/profile';
import { OfflineComponent } from './offline/offline';
import { AuthLayoutComponent } from './core/auth-layout/auth-layout.component';

export const routes: Routes = [
    { path: 'login', component: LoginComponent },
    { path: 'register', component: RegisterComponent },
    {
        path: '',
        component: AuthLayoutComponent,
        canActivate: [authGuard],
        children: [
            { path: 'dashboard', component: DashboardComponent },
            { path: 'training-history', component: TrainingHistoryComponent, canActivate: [PageHeaderGuard] },
            { path: 'my-stats', component: Stats, canActivate: [PageHeaderGuard] },
            { path: 'mi-perfil', component: ProfileComponent, canActivate: [PageHeaderGuard] },
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },
    { path: 'offline', component: OfflineComponent }
];
