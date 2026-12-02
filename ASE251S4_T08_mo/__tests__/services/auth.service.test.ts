import api from '../../services/api.service';
import { authService, ROLE_LABELS } from '../../services/auth.service';
import { storage } from '../../utils/storage';
import { STORAGE_KEYS } from '../../constants/config';
import type { SessionUser, UserRole } from '../../types';

jest.mock('../../utils/storage', () => ({
  storage: {
    setObject: jest.fn(),
    getObject: jest.fn(),
    remove: jest.fn(),
    multiRemove: jest.fn(),
    getAllKeys: jest.fn(),
  },
}));

jest.mock('../../services/api.service', () => {
  const actual = jest.requireActual('../../services/api.service');
  return {
    __esModule: true,
    default: { post: jest.fn() },
    ApiError: actual.ApiError,
    toApiError: actual.toApiError,
  };
});

const postMock = api.post as jest.Mock;
const storageMock = storage as jest.Mocked<typeof storage>;

const user: SessionUser = {
  id: 'u-1',
  name: 'Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
};

describe('AuthService', () => {
  const originalEndpoint = process.env.EXPO_PUBLIC_AUTH_ENDPOINT;
  const originalTtl = process.env.EXPO_PUBLIC_SESSION_TTL_MS;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_AUTH_ENDPOINT = 'https://identity.test/v1/authenticate';
    delete process.env.EXPO_PUBLIC_SESSION_TTL_MS;
    postMock.mockResolvedValue({ data: user });
    storageMock.setObject.mockResolvedValue(undefined);
    storageMock.getObject.mockResolvedValue(null);
    storageMock.remove.mockResolvedValue(undefined);
  });

  afterAll(() => {
    if (originalEndpoint === undefined) delete process.env.EXPO_PUBLIC_AUTH_ENDPOINT;
    else process.env.EXPO_PUBLIC_AUTH_ENDPOINT = originalEndpoint;
    if (originalTtl === undefined) delete process.env.EXPO_PUBLIC_SESSION_TTL_MS;
    else process.env.EXPO_PUBLIC_SESSION_TTL_MS = originalTtl;
  });

  describe('signIn', () => {
    it('stores the authenticated user with a savedAt timestamp', async () => {
      const result = await authService.signIn('admin', 'secret');

      expect(result).toEqual({ success: true });
      expect(postMock).toHaveBeenCalledWith('https://identity.test/v1/authenticate', {
        username: 'admin',
        password: 'secret',
      });
      expect(storageMock.setObject).toHaveBeenCalledWith(
        STORAGE_KEYS.SESSION,
        expect.objectContaining({
          user,
          savedAt: expect.any(String),
        })
      );
    });

    it('accepts nested user responses', async () => {
      postMock.mockResolvedValueOnce({ data: { user } });

      await expect(authService.signIn('admin', 'secret')).resolves.toEqual({ success: true });
      expect(storageMock.setObject).toHaveBeenCalledWith(
        STORAGE_KEYS.SESSION,
        expect.objectContaining({ user })
      );
    });

    it('fails clearly when the auth endpoint is not configured', async () => {
      delete process.env.EXPO_PUBLIC_AUTH_ENDPOINT;

      const result = await authService.signIn('admin', 'secret');

      expect(result.success).toBe(false);
      expect(result.error).toContain('no está configurada');
      expect(postMock).not.toHaveBeenCalled();
    });

    it('rejects empty credentials locally', async () => {
      await expect(authService.signIn('', '')).resolves.toEqual({
        success: false,
        error: 'Ingresa tu usuario y contraseña.',
      });
      expect(postMock).not.toHaveBeenCalled();
    });

    it('rejects malformed auth responses', async () => {
      postMock.mockResolvedValueOnce({ data: { id: 1 } });

      const result = await authService.signIn('admin', 'secret');

      expect(result.success).toBe(false);
      expect(storageMock.setObject).not.toHaveBeenCalled();
    });

    it('does not persist any credential material', async () => {
      await authService.signIn('admin', 'super-secret-password');

      const stored = storageMock.setObject.mock.calls[0][1];
      expect(JSON.stringify(stored)).not.toContain('super-secret-password');
    });
  });

  describe('loadSession', () => {
    it('restores a valid unexpired session', async () => {
      storageMock.getObject.mockResolvedValue({
        user,
        savedAt: new Date().toISOString(),
      });

      await expect(authService.loadSession()).resolves.toEqual(user);
      expect(storageMock.remove).not.toHaveBeenCalled();
    });

    it('discards an expired session using its savedAt timestamp', async () => {
      process.env.EXPO_PUBLIC_SESSION_TTL_MS = '1000';
      storageMock.getObject.mockResolvedValue({
        user,
        savedAt: new Date(Date.now() - 5000).toISOString(),
      });

      await expect(authService.loadSession()).resolves.toBeNull();
      expect(storageMock.remove).toHaveBeenCalledWith(STORAGE_KEYS.SESSION);
    });

    it('discards a session with an invalid savedAt value', async () => {
      storageMock.getObject.mockResolvedValue({ user, savedAt: 'not-a-date' });

      await expect(authService.loadSession()).resolves.toBeNull();
      expect(storageMock.remove).toHaveBeenCalledWith(STORAGE_KEYS.SESSION);
    });

    it('discards a malformed stored user', async () => {
      storageMock.getObject.mockResolvedValue({
        user: { id: '', email: 'x', role: 'ADMIN' },
        savedAt: new Date().toISOString(),
      });

      await expect(authService.loadSession()).resolves.toBeNull();
      expect(storageMock.remove).toHaveBeenCalledWith(STORAGE_KEYS.SESSION);
    });

    it('propagates storage failures so the caller can clear the session', async () => {
      storageMock.getObject.mockRejectedValue(new Error('storage unavailable'));

      await expect(authService.loadSession()).rejects.toThrow('storage unavailable');
    });
  });

  describe('signOut', () => {
    it('removes the stored session', async () => {
      await authService.signOut();

      expect(storageMock.remove).toHaveBeenCalledWith(STORAGE_KEYS.SESSION);
    });
  });

  describe('ROLE_LABELS', () => {
    it('defines a label for every supported role', () => {
      const roles: UserRole[] = [
        'ADMIN',
        'GERENTE',
        'OPERADOR',
        'SUPERVISOR',
        'TECHNICIAN',
        'LOGISTICS',
        'CERTIFICACIONES',
      ];

      roles.forEach((role) => expect(ROLE_LABELS[role]).toBeTruthy());
    });
  });
});
