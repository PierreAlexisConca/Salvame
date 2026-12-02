import { AxiosError } from 'axios';
import { ApiError, toApiError } from '../../services/api.service';

describe('API Service', () => {
  describe('ApiError', () => {
    it('should create an ApiError with message', () => {
      const error = new ApiError('Test error');

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('ApiError');
      expect(error.status).toBeUndefined();
    });

    it('should create an ApiError with message and status', () => {
      const error = new ApiError('Not found', 404);

      expect(error.message).toBe('Not found');
      expect(error.status).toBe(404);
    });
  });

  describe('toApiError', () => {
    it('should return ApiError if input is already ApiError', () => {
      const original = new ApiError('Original error', 400);

      const result = toApiError(original);

      expect(result).toBe(original);
    });

    it('should handle timeout errors', () => {
      const axiosError = new AxiosError('Timeout');
      axiosError.code = 'ECONNABORTED';

      const result = toApiError(axiosError);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.message).toContain('tardó demasiado');
    });

    it('should extract message from response data (message field)', () => {
      const axiosError = new AxiosError('Error');
      axiosError.response = {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { url: 'test' },
        data: { message: 'Invalid input data' },
      } as any;

      const result = toApiError(axiosError);

      expect(result.message).toBe('Invalid input data');
      expect(result.status).toBe(400);
    });

    it('should extract message from response data (error field)', () => {
      const axiosError = new AxiosError('Error');
      axiosError.response = {
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config: { url: 'test' },
        data: { error: 'Resource already exists' },
      } as any;

      const result = toApiError(axiosError);

      expect(result.message).toBe('Resource already exists');
      expect(result.status).toBe(409);
    });

    it('should handle HTML error responses (ignore them)', () => {
      const axiosError = new AxiosError('Error');
      axiosError.response = {
        status: 500,
        statusText: 'Internal Server Error',
        headers: {},
        config: { url: 'test' },
        data: '<html><body>Error 500</body></html>',
      } as any;

      const result = toApiError(axiosError);

      expect(result.message).toContain('Error interno del servidor');
    });

    it('should return status-specific message', () => {
      const statuses = [
        { status: 400, expected: 'inválidos' },
        { status: 401, expected: 'No autorizado' },
        { status: 403, expected: 'permisos' },
        { status: 404, expected: 'no existe' },
        { status: 409, expected: 'conflicto' },
        { status: 500, expected: 'interno' },
      ];

      statuses.forEach(({ status, expected }) => {
        const axiosError = new AxiosError('Error');
        axiosError.response = {
          status,
          statusText: 'Error',
          headers: {},
          config: { url: 'test' },
          data: {},
        } as any;

        const result = toApiError(axiosError);

        expect(result.message.toLowerCase()).toContain(expected.toLowerCase());
      });
    });

    it('should handle connection errors without response', () => {
      const axiosError = new AxiosError('Network Error');
      axiosError.response = undefined;

      const result = toApiError(axiosError);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.message).toContain('No se pudo conectar');
    });

    it('should handle generic Error', () => {
      const error = new Error('Something went wrong');

      const result = toApiError(error);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.message).toBe('Something went wrong');
    });

    it('should return generic message for unknown errors', () => {
      const result = toApiError(null);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.message).toBe('Ocurrió un error inesperado. Intenta de nuevo.');
    });

    it('should handle whitespace-only error messages', () => {
      const axiosError = new AxiosError('Error');
      axiosError.response = {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { url: 'test' },
        data: { message: '   \n  ' },
      } as any;

      const result = toApiError(axiosError);

      // Should fall back to status-specific message
      expect(result.message).toContain('inválidos');
    });
  });
});
