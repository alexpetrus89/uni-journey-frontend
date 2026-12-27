import { SecondFactorState } from '../../core/session/session.model';

/** GET /api/v1/me/second-factor */
export interface SecondFactorStatus {
  readonly state: SecondFactorState;
  /** null: no authenticator app. */
  readonly totpEnabledAt: string | null;
  readonly recoveryCodesLeft: number;
  readonly passkeys: readonly Passkey[];
}

export interface Passkey {
  readonly id: string;
  readonly label: string;
  /** A password manager may copy it to the user's other devices. */
  readonly synced: boolean;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

/** POST /api/v1/me/second-factor/totp: shown once, while setting up the app. */
export interface TotpSetup {
  /** Base32, to type when the QR code cannot be scanned. */
  readonly secret: string;
  /** SVG as a data URI. */
  readonly qrCode: string;
}

/** The recovery codes in clear: the backend keeps only their hash. Empty when the old ones still work. */
export interface RecoveryCodes {
  readonly recoveryCodes: readonly string[];
}
