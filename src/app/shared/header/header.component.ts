import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ThemeService } from '../../core/services/theme/theme.service';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-header',
    imports: [CommonModule],
    templateUrl: './header.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./header.component.scss']
})
export class HeaderComponent {

  constructor(private readonly themeService: ThemeService) {}

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  get darkMode(): boolean {
    return this.themeService.isDarkMode();
  }

}

