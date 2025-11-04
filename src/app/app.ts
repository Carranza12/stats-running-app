import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PwaInstallPromptComponent } from './shared/pwa-install-prompt/pwa-install-prompt.component';
import { PwaUpdatePromptComponent } from './shared/pwa-update-prompt/pwa-update-prompt.component';
import { OfflineBannerComponent } from './shared/offline-banner/offline-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PwaInstallPromptComponent, PwaUpdatePromptComponent, OfflineBannerComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css'
})
export class App {
  protected title = 'fitness-app';
}
