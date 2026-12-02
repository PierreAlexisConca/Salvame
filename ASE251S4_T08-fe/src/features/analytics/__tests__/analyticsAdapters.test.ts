import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError, AxiosHeaders } from 'axios';
import { buildParams, validateFilters } from '../utils/params.ts';
import {
  extractEnvelopePayload,
  normalizeAgrochemicalCategory,
  normalizeClientCountry,
  normalizeClientKpi,
  normalizeProductCategorySummary,
  normalizeSenasaExpiry,
} from '../utils/normalizers.ts';
import { EMPTY_ANALYTICS_FILTERS } from '../types.ts';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage.ts';
import { formatIsoDateToDdMmYyyy, parseLocalDateString } from '../../../shared/utils/dateUtils.ts';
import { validateApplication } from '../../../shared/utils/validators.ts';
import { validateApplicationPayload } from '../../../shared/utils/runtimeValidators.ts';

describe('analytics envelope, normalizers, and error extraction', () => {
  it('extracts data arrays, single objects, null data, and raw arrays safely', () => {
    const wrappedList = extractEnvelopePayload({
      status: 'success',
      count: 2,
      data: [{ category: 'HERBICIDE' }, null, { category: 'FUNGICIDE' }],
    });
    assert.equal(wrappedList.count, 2);
    assert.equal(wrappedList.items.length, 2);

    const singleObject = extractEnvelopePayload({
      status: 'success',
      data: { totalCustomers: 33, clientesActivos: 30 },
    });
    assert.equal(singleObject.items.length, 1);
    assert.equal(singleObject.items[0]['totalCustomers'], 33);

    const nullData = extractEnvelopePayload({ status: 'success', count: 0, data: null });
    assert.equal(nullData.items.length, 0);

    const directArray = extractEnvelopePayload([{ country: 'Perú', totalCustomers: 20 }]);
    assert.equal(directArray.items.length, 1);
  });

  it('normalizes FastAPI English/Spanish mixed field names and nulls without throwing', () => {
    const kpi = normalizeClientKpi(
      {
        totalCustomers: 33,
        clientesActivos: 30,
        clientesInactivos: 3,
        totalPaises: 8,
        totalTiposCliente: 6,
        tasaActividad: 90.9,
      },
      0,
    );
    assert.equal(kpi.totalClientes, 33);
    assert.equal(kpi.clientesActivos, 30);

    const country = normalizeClientCountry({ country: null, totalCustomers: 5 }, 0);
    assert.equal(country.pais, 'Sin país');
    assert.equal(country.totalClientes, 5);

    const prodCat = normalizeProductCategorySummary(
      {
        category: 'Fertilizantes',
        totalProductos: 8,
        stockTotal: 120,
        valorTotalInventario: 5400,
        precioPromedio: 45,
        productosStockBajo: 2,
      },
      0,
    );
    assert.equal(prodCat.categoria, 'Fertilizantes');

    const agroCat = normalizeAgrochemicalCategory({ category: 'HERBICIDE', totalProductos: 4 }, 0);
    assert.equal(agroCat.categoria, 'HERBICIDE');
    assert.equal(agroCat.dosisPromedioHa, 0);

    const senasa = normalizeSenasaExpiry(
      { nombreComercial: 'Roundup', category: 'HERBICIDE', daysToExpire: 15, estadoAlerta: 'URGENTE' },
      0,
    );
    assert.equal(senasa.diasParaVencer, 15);
    assert.equal(senasa.categoria, 'HERBICIDE');
  });

  it('extracts FastAPI detail and Spring error messages while hiding internal traces', () => {
    const fastapiErr = new AxiosError('Request failed', '400', undefined, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { detail: 'Parámetros inválidos: date_to debe ser mayor o igual a date_from' },
    });
    assert.equal(
      getApiErrorMessage(fastapiErr, 'Fallback'),
      'Parámetros inválidos: date_to debe ser mayor o igual a date_from',
    );

    const springValidationErr = new AxiosError('Request failed', '400', undefined, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { error: 'The applied dose exceeds the maximum recommended dose of 2.5', status: 400 },
    });
    assert.equal(
      getApiErrorMessage(springValidationErr, 'Fallback'),
      'The applied dose exceeds the maximum recommended dose of 2.5',
    );

    const internalErr = new AxiosError('Request failed', '500', undefined, undefined, {
      status: 500,
      statusText: 'Internal Server Error',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { message: 'java.lang.NullPointerException at pe.edu.vallegrande...' },
    });
    assert.equal(getApiErrorMessage(internalErr, 'Fallback'), 'Fallback');
  });
});

describe('analytics query params and validation', () => {
  it('builds canonical FastAPI query params and trims campoNombre', () => {
    const params = buildParams(
      {
        ...EMPTY_ANALYTICS_FILTERS,
        year: 2026,
        month: 11,
        fromDate: '2026-11-01',
        toDate: '2026-11-30',
        category: 'HERBICIDE',
        status: 'COMPLETED',
        fieldName: '  Campo Norte  ',
      },
      { period: true, category: true, status: true, field: true },
    );

    assert.deepEqual(params, {
      year: 2026,
      month: 11,
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      category: 'HERBICIDE',
      status: 'COMPLETED',
      campoNombre: 'Campo Norte',
    });
  });

  it('omits whitespace-only campoNombre so FastAPI min_length=1 does not 400', () => {
    const params = buildParams(
      { ...EMPTY_ANALYTICS_FILTERS, fieldName: '   ' },
      { field: true },
    );
    assert.deepEqual(params, {});
  });

  it('rejects month without year', () => {
    const err = validateFilters({ ...EMPTY_ANALYTICS_FILTERS, month: 11 });
    assert.ok(err && err.includes('año'));
  });
});

describe('application date formatting and payload validation', () => {
  it('converts YYYY-MM-DD to dd/MM/yyyy for Spring Boot LocalDate @JsonFormat', () => {
    assert.equal(formatIsoDateToDdMmYyyy('2026-11-30'), '30/11/2026');
    assert.equal(formatIsoDateToDdMmYyyy('30/11/2026'), '30/11/2026');
    assert.equal(parseLocalDateString('30/11/2026'), '2026-11-30');
  });

  it('validates application form fields including responsible and maxDose', () => {
    const validErr = validateApplication({
      applicationDate: '2026-11-30',
      agrochemicalId: '650f1a2b3c4d5e6f7a8b9c30',
      fieldSector: 'Campo Norte',
      cropType: 'Palto',
      applicatorName: 'Juan Pérez',
      appliedAreaHectares: '5.5',
      dosePerHectare: '2.0',
      maxDose: 3.0,
    });
    assert.equal(validErr, null);

    const missingRespErr = validateApplication({
      applicationDate: '2026-11-30',
      agrochemicalId: '650f1a2b3c4d5e6f7a8b9c30',
      fieldSector: 'Campo Norte',
      cropType: 'Palto',
      applicatorName: '',
      appliedAreaHectares: '5.5',
      dosePerHectare: '2.0',
    });
    assert.ok(missingRespErr && missingRespErr.includes('aplicador'));

    const maxDoseErr = validateApplication({
      applicationDate: '2026-11-30',
      agrochemicalId: '650f1a2b3c4d5e6f7a8b9c30',
      fieldSector: 'Campo Norte',
      cropType: 'Palto',
      applicatorName: 'Juan Pérez',
      appliedAreaHectares: '5.5',
      dosePerHectare: '4.0',
      maxDose: 3.0,
    });
    assert.ok(maxDoseErr && maxDoseErr.includes('dosis máxima'));
  });

  it('maps AgrochemicalApplicationResponse with nested details from Spring Boot', () => {
    const parsed = validateApplicationPayload({
      id: 12,
      applicationNumber: 'APP-20261130-001',
      fieldName: 'Lote Sur',
      areaHectares: 4.5,
      applicationDate: '2026-11-30',
      responsible: 'Ana Torres',
      status: 'SCHEDULED',
      remarks: 'Cultivo: Uva',
      totalCost: 320.5,
      details: [
        {
          id: 99,
          agrochemicalId: 'agro-1',
          agrochemicalName: 'Glifosato Max',
          appliedDose: 1.5,
          unitMeasure: 'L/ha',
          treatedAreaHectares: 4.5,
        },
      ],
    });

    assert.equal(parsed.id, '12');
    assert.equal(parsed.fieldSector, 'Lote Sur');
    assert.equal(parsed.appliedAreaHectares, 4.5);
    assert.equal(parsed.applicatorName, 'Ana Torres');
    assert.equal(parsed.agrochemicalId, 'agro-1');
    assert.equal(parsed.agrochemicalName, 'Glifosato Max');
    assert.equal(parsed.dosePerHectare, 1.5);
    assert.equal(parsed.unitMeasure, 'L/ha');
  });
});
