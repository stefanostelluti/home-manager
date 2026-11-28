import type { AuthUser } from '../types/models';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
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

/**
 * Avvia l'accesso Google OAuth 2.0 tramite Google Identity Services
 * e applica rigorosamente la whitelist delle email autorizzate.
 */
export async function signInWithGoogle(
  clientId: string,
  allowedEmails: string[]
): Promise<AuthUser> {
  if (!clientId.trim()) {
    throw new Error('Configura prima il tuo Client ID Google OAuth 2.0.');
  }
  if (!isGisLoaded()) {
    throw new Error(
      'Lo script di Google Identity Services è ancora in caricamento o bloccato. Verifica la connessione e ricarica la pagina.'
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

  return new Promise<AuthUser>((resolve, reject) => {
    const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: clientId.trim(),
      scope: SCOPES,
      callback: async (tokenResponse) => {
        if (tokenResponse.error || !tokenResponse.access_token) {
          reject(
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
            reject(new UnauthorizedEmailError(email || 'sconosciuto'));
            return;
          }

          const expiresIn = tokenResponse.expires_in ?? 3500;
          resolve({
            email,
            name: profile.name || email.split('@')[0],
            picture: profile.picture,
            accessToken,
            expiresAt: Date.now() + expiresIn * 1000,
            isDemo: false,
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Verifica autenticazione non riuscita.'));
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}

export function signOutGoogle(user: AuthUser | null): void {
  if (user && !user.isDemo && user.accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(user.accessToken);
  }
}
