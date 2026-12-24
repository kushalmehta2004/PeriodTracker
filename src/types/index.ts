export type Role = 'tracker' | 'partner';

export type Goal = 'track' | 'ttc' | 'pregnant' | 'perimenopause';

export interface Profile {
  user_id: string;
  role: Role;
  display_name: string | null;
  timezone: string;
}

export interface OnboardingData {
  user_id: string;
  birth_year: number | null;
  timezone: string | null;
  goal: Goal | null;
  birth_control: string | null;
  conditions: string[] | null;
  app_lock_enabled: boolean;
  onboarding_complete: boolean;
}

export interface VaultKey {
  user_id: string;
  salt: string;
  rounds: number;
  passphrase_iv: string;
  locked_by_passphrase: string;
  recovery_salt: string;
  recovery_iv: string;
  locked_by_recovery: string;
}

// Stored in memory only — never persisted
export interface UnlockedVault {
  key: CryptoKey;
  rawKey: ArrayBuffer; // kept for HMAC id generation
}
