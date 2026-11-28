import type { AuthUser } from '../types/models';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            hint?: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string; hint?: string }) => void;
          };
          revoke: (token: string, callback?: () => void) => void;
        };
      };
    };
  }
}

export class UnauthorizedEmailError extends Error {
  email: string;
  constructor(email: string) {
    super(`Accesso negato: "${email}" non è presente nella whitelist degli indirizzi autorizzati.`);
    this.name = 'UnauthorizedEmailError';
    this.email = email;
  }
}

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'openid',
  'email',
  'profile',
].join(' ');

export function isGisLoaded(): boolean {
  return Boolean(window.google?.accounts?.oauth2?.initTokenClient);
}

export async function waitForGis(timeoutMs = 5000): Promise<boolean> {
  if (isGisLoaded()) return true;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 120));
    if (isGisLoaded()) return true;
  }
  return isGisLoaded();
}

export interface SignInOptions {
  /** '' tenta rinnovo rapido/silenzioso senza schermata selezione account; 'select_account' mostra il selettore */
  prompt?: '' | 'select_account' | 'none';
  /** Email dell'utente già noto per saltare la scelta account */
  hint?: string;
  /** Timeout opzionale (utile per i tentativi silenziosi in background) */
  timeoutMs?: number;
}

/**
 * Avvia l'accesso Google OAuth 2.0 tramite Google Identity Services
 * e applica rigorosamente la whitelist delle email autorizzate.
 */
export async function signInWithGoogle(
  clientId: string,
  allowedEmails: string[],
  options: SignInOptions = {}
): Promise<AuthUser> {
  if (!clientId.trim()) {
    throw new Error('Client ID Google OAuth 2.0 non configurato.');
  }

  const loaded = await waitForGis(5000);
  if (!loaded) {
    throw new Error(
      'Lo script di Google Identity Services non è ancora disponibile. Verifica la connessione e ricarica la pagina.'
    );
  }

  const normalizedWhitelist = allowedEmails
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (normalizedWhitelist.length === 0) {
    throw new Error(
      'Requisito di sicurezza: configura almeno un indirizzo email autorizzato nella whitelist.'
    );
  }

  const prompt = options.prompt ?? 'select_account';

  return new Promise<AuthUser>((resolve, reject) => {
    let settled = false;
    let timer: number | undefined;

    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      if (timer) window.clearTimeout(timer);
      reject(err);
    };

    const finishResolve = (user: AuthUser) => {
      if (settled) return;
      settled = true;
      if (timer) window.clearTimeout(timer);
      resolve(user);
    };

    if (options.timeoutMs) {
      timer = window.setTimeout(() => {
        finishReject(new Error('Timeout rinnovo sessione Google.'));
      }, options.timeoutMs);
    }

    const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: clientId.trim(),
      scope: SCOPES,
      hint: options.hint,
      error_callback: (err) => {
        finishReject(
          new Error(err?.message || err?.type || 'Finestra di accesso chiusa o bloccata.')
        );
      },
      callback: async (tokenResponse) => {
        if (tokenResponse.error || !tokenResponse.access_token) {
          finishReject(
            new Error(
              tokenResponse.error_description ||
                tokenResponse.error ||
                'Accesso con Google annullato o non riuscito.'
            )
          );
          return;
        }

        const accessToken = tokenResponse.access_token;
        try {
          const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (!userInfoRes.ok) {
            throw new Error('Impossibile verificare il profilo dell’account Google.');
          }

          const profile = (await userInfoRes.json()) as {
            email?: string;
            name?: string;
            picture?: string;
          };

          const email = (profile.email || '').trim().toLowerCase();
          if (!email || !normalizedWhitelist.includes(email)) {
            window.google?.accounts?.oauth2?.revoke(accessToken);
            finishReject(new UnauthorizedEmailError(email || 'sconosciuto'));
            return;
          }

          const expiresIn = tokenResponse.expires_in ?? 3500;
          finishResolve({
            email,
            name: profile.name || email.split('@')[0],
            picture: profile.picture,
            accessToken,
            expiresAt: Date.now() + expiresIn * 1000,
            isDemo: false,
          });
        } catch (err) {
          finishReject(
            err instanceof Error ? err : new Error('Verifica autenticazione non riuscita.')
          );
        }
      },
    });

    tokenClient.requestAccessToken({
      prompt,
      ...(options.hint ? { hint: options.hint } : {}),
    });
  });
}

export function signOutGoogle(user: AuthUser | null): void {
  if (user && !user.isDemo && user.accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(user.accessToken);
  }
}
