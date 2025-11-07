import { Injectable, inject } from '@angular/core';
import { CanActivate } from '@angular/router';
import { PageHeaderService } from '../services/page-header.service';

@Injectable({
  providedIn: 'root'
})
export class PageHeaderGuard implements CanActivate {
  private pageHeaderService = inject(PageHeaderService);

  canActivate(): boolean {
    // Reset header when navigating to a new route
    this.pageHeaderService.resetHeader();
    return true;
  }
}