export interface StoredSession {
  id: string;
  user_id: string;
}

// Port. Tokens arrive here as hashes only.
export abstract class CredentialRepository {
  /** Counts one more attempt in the current window and returns the total. */
  abstract countLoginAttempt(email: string): Promise<number>;
  abstract clearLoginAttempts(email: string): Promise<void>;

  abstract createSession(userId: string, tokenHash: string): Promise<string>;
  /** Null when the session has ended, or its user is deleted or inactive. */
  abstract findSession(tokenHash: string): Promise<StoredSession | null>;
  abstract deleteSession(tokenHash: string): Promise<void>;

  /** Also ends every other session. */
  abstract changePassword(
    userId: string,
    passwordHash: string,
    keepSessionId: string,
  ): Promise<void>;
}
