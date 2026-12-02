/**
 * Automated unit tests for client validation logic.
 * Covers the positive creation flow and negative RUC/DNI validation.
 * Uses Node.js built-in test runner (node --test).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateClient } from '../../../shared/utils/validators.ts';

// ============================================================================
// REACT4-57 — Positive flow: Valid client creation passes validation
// ============================================================================
describe('validateClient — positive flow', () => {
  it('should accept a valid client with all fields', () => {
    const result = validateClient({
      businessName: 'Agrícola San Juan S.A.C.',
      documentNumber: '20123456789',
      phone: '987654321',
      email: 'contacto@sanjuan.pe',
    });
    assert.equal(result, null, 'Valid client should return null (no errors)');
  });

  it('should accept a client with minimal required fields', () => {
    const result = validateClient({
      businessName: 'Cliente Mínimo',
    });
    assert.equal(result, null, 'Client with only businessName should pass');
  });

  it('should accept a client with valid DNI (8 digits)', () => {
    const result = validateClient({
      businessName: 'Juan Pérez',
      documentNumber: '12345678',
    });
    assert.equal(result, null, 'Valid DNI should pass');
  });

  it('should accept a client with valid RUC starting with 10', () => {
    const result = validateClient({
      businessName: 'Persona Natural EIRL',
      documentNumber: '10123456789',
    });
    assert.equal(result, null, 'RUC starting with 10 should pass');
  });
});

// ============================================================================
// REACT4-58 — Negative flow: Invalid data must be rejected
// ============================================================================
describe('validateClient — negative cases', () => {
  it('should reject empty business name', () => {
    const result = validateClient({ businessName: '' });
    assert.ok(result !== null, 'Empty businessName should fail');
    assert.ok(result!.includes('obligatorio'));
  });

  it('should reject short business name (less than 3 chars)', () => {
    const result = validateClient({ businessName: 'AB' });
    assert.ok(result !== null, 'Short businessName should fail');
    assert.ok(result!.includes('al menos 3 caracteres'));
  });

  it('should reject RUC with letters (e.g. 2012345678A)', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      documentNumber: '2012345678A',
    });
    assert.ok(result !== null, 'RUC with letters should fail');
    assert.ok(result!.includes('únicamente números'));
  });

  it('should reject incomplete RUC (e.g. 2012345678 - 10 digits)', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      documentNumber: '2012345678',
    });
    assert.ok(result !== null, 'Incomplete RUC should fail');
    assert.equal(result, 'El documento debe ser un DNI (8 dígitos) o RUC (11 dígitos)');
  });

  it('should reject document with invalid length (not 8 or 11)', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      documentNumber: '123456',
    });
    assert.ok(result !== null, 'Document with 6 digits should fail');
    assert.equal(result, 'El documento debe ser un DNI (8 dígitos) o RUC (11 dígitos)');
  });

  it('should reject RUC that does not start with 10 or 20', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      documentNumber: '30123456789',
    });
    assert.ok(result !== null, 'RUC starting with 30 should fail');
    assert.ok(result!.includes('comenzar con 10 o 20'));
  });

  it('should reject invalid email format', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      email: 'correo-sin-arroba.com',
    });
    assert.ok(result !== null, 'Invalid email should fail');
    assert.ok(result!.includes('correo electrónico'));
  });

  it('should reject phone that does not start with 9', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      phone: '812345678',
    });
    assert.ok(result !== null, 'Phone not starting with 9 should fail');
    assert.ok(result!.includes('celular de Perú'));
  });

  it('should reject phone with wrong length', () => {
    const result = validateClient({
      businessName: 'Empresa Test',
      phone: '98765432',
    });
    assert.ok(result !== null, 'Phone with 8 digits should fail');
    assert.ok(result!.includes('celular de Perú'));
  });
});
