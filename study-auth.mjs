import { betterAuth } from 'better-auth';
import { fromNodeHeaders } from 'better-auth/node';

export function createStudyIdentity({ database, origin, secret }) {
  const baseURL = new URL(origin).origin;
  if (!secret || secret.length < 32) throw new Error('STUDY_AUTH_SECRET must be at least 32 characters.');
  const auth = betterAuth({
    appName: 'history-timeline', baseURL, basePath: '/api/study',
    secret, database,
    emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128, autoSignIn: true },
    user: { modelName: 'study.auth_user', deleteUser: { enabled: true } },
    session: { modelName: 'study.auth_session' },
    account: { modelName: 'study.auth_account' },
    verification: { modelName: 'study.auth_verification' },
    advanced: {
      useSecureCookies: baseURL.startsWith('https:'),
      cookiePrefix: 'history-timeline',
      defaultCookieAttributes: { sameSite: 'strict' },
    },
    rateLimit: { enabled: true },
  });

  return (request, response) => {
    const headers = fromNodeHeaders(request.headers);
    const call = async (method, body) => {
      try {
        const result = await auth.api[method]({ headers, body, returnHeaders: true });
        for (const cookie of result.headers.getSetCookie()) response.appendHeader('Set-Cookie', cookie);
        return { data: result.response };
      } catch (error) {
        return { error: { status: error.statusCode ?? 503, code: error.body?.code } };
      }
    };
    return {
      hasSession: Boolean(headers.get('cookie')),
      auth: {
        getSession: () => call('getSession'),
        signUp: { email: data => call('signUpEmail', data) },
        signIn: { email: data => call('signInEmail', data) },
        signOut: () => call('signOut'),
        changePassword: data => call('changePassword', data),
        deleteUser: data => call('deleteUser', data),
      },
    };
  };
}

const messages = {
  EMAIL_ALREADY_EXISTS: 'Este e-mail já está em uso.',
  USER_ALREADY_EXISTS: 'Este e-mail já está em uso.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Este e-mail já está em uso.',
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
  INVALID_PASSWORD: 'A senha atual está incorreta.',
  EMAIL_NOT_VERIFIED: 'Confirme o e-mail para entrar.',
};

export function authError(error) {
  const status = error.status ?? 503;
  if (status >= 500) return { status: 503, message: 'Conta temporariamente indisponível.' };
  if (status === 429) return { status, message: 'Muitas tentativas. Aguarde e tente novamente.' };
  return { status, message: messages[error.code] ?? 'Confira os dados da conta e tente novamente.' };
}

export const validPassword = password => typeof password === 'string' && password.length >= 8 && password.length <= 128;

export function accountFields(data, signup) {
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const password = data.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !validPassword(password) || (signup && (name.length < 1 || name.length > 100))) return null;
  return signup ? { name, email, password } : { email, password, rememberMe: true };
}
