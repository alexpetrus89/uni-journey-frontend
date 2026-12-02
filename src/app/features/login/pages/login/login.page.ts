import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth/auth.service';
import { API } from '../../../../core/config/api-endpoints';
import { ApiError } from '../../../../core/models/error/api-error.model';

@Component({
    selector: 'app-login',
    templateUrl: './login.page.html',
    styleUrls: ['./login.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, RouterModule]
})
export class LoginPage implements OnInit {

  username = '';
  password = '';

  errorMessage: string | null = null;
  greeting = '';

  darkMode: boolean = false;
  isLoading: boolean = false;

  constructor(private readonly authService: AuthService) {}


  /* ================= LIFECYCLE =============== */
  ngOnInit(): void {
    this.initGreeting();
  }


  /* =================== LOGIN ================= */
  login(): void {
    this.errorMessage = null;
    this.isLoading = true;

    this.authService.login({ username: this.username, password: this.password })
      .subscribe({
        next: () => {
          this.isLoading = false;
          globalThis.location.href = API.auth.profile;
        },

        error: (err: ApiError) => {
          this.isLoading = false;
          switch (err?.code) {
            case 'INVALID_CREDENTIALS':
              this.errorMessage = 'Invalid username or password.';
              break;
            case 'TOO_MANY_REQUESTS':
              this.errorMessage = 'Too many login attempts. Please wait and try again.';
              break;
            case 'CSRF_TOKEN_INVALID':
              this.errorMessage = 'Your session has expired. Please reload the page.';
              break;
            case 'SERVICE_UNAVAILABLE':
              this.errorMessage = 'Service temporarily unavailable. Please try again later.';
              break;
            default:
              this.errorMessage = 'Unexpected error during login. Please try again.';
          }
        }

      });
  }

  loginWithGoogle(): void {
    globalThis.location.href = API.auth.google;
  }

  loginWithGithub(): void {
    globalThis.location.href = API.auth.github;
  }


  /* ================ PRIVATE ================= */
  private initGreeting(): void {
    const hour = new Date().getHours();
    if (hour < 12) this.greeting = 'Good morning! Login to your account.';
    else if (hour < 18) this.greeting = 'Good afternoon! Login to your account.';
    else this.greeting = 'Good evening! Login to your account.';
  }


}
