import AsyncStorage from '@react-native-async-storage/async-storage';
import storage from '../../utils/storage';

jest.mock('@react-native-async-storage/async-storage');

describe('Storage Utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('set', () => {
    it('should store a string value', async () => {
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

      await storage.set('key', 'value');

      expect(AsyncStorage.setItem).toHaveBeenCalledWith('key', 'value');
    });

    it('should reject if setItem fails', async () => {
      const error = new Error('Storage error');
      (AsyncStorage.setItem as jest.Mock).mockRejectedValue(error);

      await expect(storage.set('key', 'value')).rejects.toThrow('Storage error');
    });
  });

  describe('get', () => {
    it('should retrieve a string value', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('value');

      const result = await storage.get('key');

      expect(result).toBe('value');
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('key');
    });

    it('should return null if key not found', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      const result = await storage.get('missing-key');

      expect(result).toBeNull();
    });

    it('should reject if getItem fails', async () => {
      const error = new Error('Storage error');
      (AsyncStorage.getItem as jest.Mock).mockRejectedValue(error);

      await expect(storage.get('key')).rejects.toThrow('Storage error');
    });
  });

  describe('setObject', () => {
    it('should store an object as JSON string', async () => {
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
      const obj = { id: 1, name: 'Test' };

      await storage.setObject('key', obj);

      expect(AsyncStorage.setItem).toHaveBeenCalledWith('key', JSON.stringify(obj));
    });

    it('should handle complex objects', async () => {
      (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
      const obj = {
        id: 1,
        nested: { a: 1, b: 2 },
        array: [1, 2, 3],
      };

      await storage.setObject('key', obj);

      expect(AsyncStorage.setItem).toHaveBeenCalledWith('key', JSON.stringify(obj));
    });
  });

  describe('getObject', () => {
    it('should retrieve and parse an object', async () => {
      const obj = { id: 1, name: 'Test' };
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(obj));

      const result = await storage.getObject('key');

      expect(result).toEqual(obj);
    });

    it('should return null if key not found', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      const result = await storage.getObject('missing-key');

      expect(result).toBeNull();
    });

    it('should return null if JSON is invalid', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('invalid json {');

      const result = await storage.getObject('key');

      expect(result).toBeNull();
    });

    it('should handle corrupted data gracefully', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('{"incomplete": ');

      const result = await storage.getObject('key');

      expect(result).toBeNull();
    });

    it('should reject if getItem fails', async () => {
      const error = new Error('Storage error');
      (AsyncStorage.getItem as jest.Mock).mockRejectedValue(error);

      await expect(storage.getObject('key')).rejects.toThrow('Storage error');
    });
  });

  describe('remove', () => {
    it('should remove a key', async () => {
      (AsyncStorage.removeItem as jest.Mock).mockResolvedValue(undefined);

      await storage.remove('key');

      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('key');
    });

    it('should reject if removeItem fails', async () => {
      const error = new Error('Storage error');
      (AsyncStorage.removeItem as jest.Mock).mockRejectedValue(error);

      await expect(storage.remove('key')).rejects.toThrow('Storage error');
    });
  });

  describe('multiRemove', () => {
    it('should remove multiple keys', async () => {
      (AsyncStorage.multiRemove as jest.Mock).mockResolvedValue(undefined);
      const keys = ['key1', 'key2', 'key3'];

      await storage.multiRemove(keys);

      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith(keys);
    });

    it('should reject if multiRemove fails', async () => {
      const error = new Error('Storage error');
      (AsyncStorage.multiRemove as jest.Mock).mockRejectedValue(error);

      await expect(storage.multiRemove(['key1'])).rejects.toThrow('Storage error');
    });
  });
});
