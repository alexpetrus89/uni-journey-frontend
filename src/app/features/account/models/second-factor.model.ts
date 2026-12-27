import { SecondFactorState } from '../../../core/session/session.model';

/** GET /api/v1/me/second-factor */
export interface SecondFactorStatus {
  readonly state: SecondFactorState;
  readonly totpEnabledAt: string | null;
  readonly recoveryCodesLeft: number;
}

/** POST /api/v1/me/second-factor/totp: shown once, while setting up the app. */
export interface TotpSetup {
  /** Base32, to type when the QR code cannot be scanned. */
  readonly secret: string;
  /** SVG as a data URI. */
  readonly qrCode: string;
}

/** The recovery codes in clear: the backend keeps only their hash. */
export interface RecoveryCodes {
  readonly recoveryCodes: readonly string[];
}
