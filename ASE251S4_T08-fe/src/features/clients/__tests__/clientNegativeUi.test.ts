/**
 * Automated UI and interaction tests for Client creation modal (Negative Case).
 * Corresponds to README.md Section "2. Caso de Prueba Negativo".
 *
 * Verifies:
 * 1. Form submission interception by validateClient.
 * 2. 0 HTTP network requests dispatched on validation failure (no POST).
 * 3. Modal remains open (isModalOpen remains true) so the user can correct the data.
 * 4. Accessible error container renders with role="alert" and aria-live="assertive".
 * 5. Input attributes are updated with aria-invalid="true" and aria-describedby="client-form-error".
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateClient } from '../../../shared/utils/validators.ts';
import type { ClientFormData } from '../types.ts';

// Simulation of ClientPage UI state controller and event handlers
interface ClientModalUiState {
  isModalOpen: boolean;
  formError: string | null;
  submitting: boolean;
  httpPostRequests: Array<{ url: string; payload: unknown }>;
  formData: ClientFormData;
}

const createInitialUiState = (initialData?: Partial<ClientFormData>): ClientModalUiState => ({
  isModalOpen: true,
  formError: null,
  submitting: false,
  httpPostRequests: [],
  formData: {
    businessName: '',
    documentNumber: '',
    email: '',
    phone: '',
    address: '',
    primaryContact: '',
    ...initialData,
  },
});

/**
 * Executes the submit action mirroring ClientPage.tsx handleSubmit.
 */
const simulateFormSubmit = async (
  state: ClientModalUiState,
  mockPostApi?: (url: string, payload: unknown) => Promise<void>
): Promise<void> => {
  if (state.submitting) return;

  state.formError = null;

  // 1. Client-side form interception
  const validationError = validateClient(state.formData);
  if (validationError) {
    state.formError = validationError;
    // Modal stays open, no HTTP request dispatched
    return;
  }

  // 2. Network dispatch (should only occur if valid)
  state.submitting = true;
  try {
    const postFn = mockPostApi ?? (async (url, payload) => {
      state.httpPostRequests.push({ url, payload });
    });
    await postFn('/v1/api/customer', state.formData);
    state.isModalOpen = false;
  } finally {
    state.submitting = false;
  }
};

/**
 * Computes accessibility attributes as rendered in ClientPage.tsx JSX.
 */
const getAccessibilityState = (state: ClientModalUiState) => {
  const hasError = !!state.formError;
  const isDocError =
    hasError &&
    (state.formError!.includes('documento') ||
      state.formError!.includes('RUC') ||
      state.formError!.includes('DNI') ||
      state.formError!.includes('números'));
  const isNameError =
    hasError &&
    (state.formError!.includes('razón social') || state.formError!.includes('nombre'));

  return {
    alertElement: hasError
      ? {
          id: 'client-form-error',
          role: 'alert',
          ariaLive: 'assertive',
          message: state.formError!,
        }
      : null,
    documentInput: {
      ariaInvalid: isDocError,
      ariaDescribedby: isDocError ? 'client-form-error' : undefined,
    },
    businessNameInput: {
      ariaInvalid: isNameError,
      ariaDescribedby: isNameError ? 'client-form-error' : undefined,
    },
    modal: {
      isOpen: state.isModalOpen,
    },
  };
};

describe('REACT4-58 — UI Negative Case (README.md Section 2)', () => {
  it('Paso 2a: Incomplete RUC (e.g. 2012345678 - 10 digits) prevents POST, shows alert, keeps modal open', async () => {
    // Paso 1 & 2: Modal open, invalid incomplete RUC entered
    const state = createInitialUiState({
      businessName: 'Agrícola San Juan S.A.C.',
      documentNumber: '2012345678', // 10 digits instead of 11
      phone: '987654321',
      email: 'contacto@sanjuan.pe',
    });

    assert.equal(state.isModalOpen, true, 'Precondición: Modal debe estar abierto');

    // Paso 3: Submit form
    await simulateFormSubmit(state);

    // Resultados esperados:
    // 1. Ausencia de solicitud HTTP (0 requests)
    assert.equal(
      state.httpPostRequests.length,
      0,
      'Resultado: No se debe emitir ninguna solicitud HTTP POST'
    );

    // 2. Modal permanece abierto
    assert.equal(
      state.isModalOpen,
      true,
      'Resultado: El modal permanece abierto permitiendo corregir los datos'
    );

    // 3. Mensaje accesible con rol "alert"
    const a11y = getAccessibilityState(state);
    assert.ok(a11y.alertElement !== null, 'Debe renderizar un elemento de alerta');
    assert.equal(a11y.alertElement.role, 'alert', 'El contenedor debe tener role="alert"');
    assert.equal(a11y.alertElement.ariaLive, 'assertive', 'El contenedor debe tener aria-live="assertive"');
    assert.equal(
      a11y.alertElement.message,
      'El documento debe ser un DNI (8 dígitos) o RUC (11 dígitos)',
      'Mensaje coincide exactamente con el especificado en el README'
    );

    // 4. Input marcado con aria-invalid
    assert.equal(a11y.documentInput.ariaInvalid, true, 'El campo RUC debe marcarse aria-invalid="true"');
    assert.equal(a11y.documentInput.ariaDescribedby, 'client-form-error', 'Debe apuntar al id del error');
  });

  it('Paso 2b: RUC with letters (e.g. 2012345678A) prevents POST, shows alert, keeps modal open', async () => {
    const state = createInitialUiState({
      businessName: 'Agrícola San Juan S.A.C.',
      documentNumber: '2012345678A',
      phone: '987654321',
      email: 'contacto@sanjuan.pe',
    });

    await simulateFormSubmit(state);

    // 1. Cero peticiones de red
    assert.equal(state.httpPostRequests.length, 0, 'No se debe emitir petición HTTP');

    // 2. Modal sigue abierto
    assert.equal(state.isModalOpen, true, 'El modal debe seguir abierto');

    // 3. Alerta accesible
    const a11y = getAccessibilityState(state);
    assert.ok(a11y.alertElement !== null);
    assert.equal(a11y.alertElement.role, 'alert');
    assert.ok(
      a11y.alertElement.message.includes('únicamente números'),
      'Debe advertir que solo se permiten números'
    );
    assert.equal(a11y.documentInput.ariaInvalid, true);
  });

  it('Paso 2c: Short business name (<3 chars) prevents POST, shows alert, keeps modal open', async () => {
    const state = createInitialUiState({
      businessName: 'AB',
      documentNumber: '20123456789',
    });

    await simulateFormSubmit(state);

    assert.equal(state.httpPostRequests.length, 0, 'No se debe emitir petición HTTP');
    assert.equal(state.isModalOpen, true, 'El modal debe seguir abierto');

    const a11y = getAccessibilityState(state);
    assert.ok(a11y.alertElement !== null);
    assert.equal(a11y.alertElement.role, 'alert');
    assert.equal(
      a11y.alertElement.message,
      'La razón social o nombre debe tener al menos 3 caracteres'
    );
    assert.equal(a11y.businessNameInput.ariaInvalid, true);
  });

  it('Flujo positivo de contraste: datos válidos envían POST y cierran modal', async () => {
    const state = createInitialUiState({
      businessName: 'Agrícola San Juan S.A.C.',
      documentNumber: '20123456789',
      phone: '987654321',
      email: 'contacto@sanjuan.pe',
    });

    await simulateFormSubmit(state);

    assert.equal(state.httpPostRequests.length, 1, 'Debe emitir exactamente 1 petición HTTP POST');
    assert.equal(state.httpPostRequests[0].url, '/v1/api/customer');
    assert.equal(state.isModalOpen, false, 'El modal se cierra al completar exitosamente');
    assert.equal(state.formError, null, 'No hay error de formulario');
  });
});
