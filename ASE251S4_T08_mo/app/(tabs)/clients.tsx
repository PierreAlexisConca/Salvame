import { useCallback, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton, AppHeader, AppInput, SelectField, ExportButton, ImportButton } from '../../components/common';
import { ConfirmDialog } from '../../components/common/confirm-dialog';
import {
  Badge,
  BottomSheetModal,
  CustomerStateBadge,
  EmptyState,
  ErrorBanner,
  FilterTabs,
  SkeletonCard,
} from '../../components/ui';
import { useCrudResource, useSoftDelete } from '../../hooks/use-resource';
import { customerService, isCustomerActive } from '../../services';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';
import { formatDate } from '../../utils/format';
import type { Customer, CustomerInput, StatusFilter } from '../../types';

// El código siempre arranca con el prefijo CLI- — el usuario solo escribe el número
const CODE_PREFIX = 'CLI-';

// Reglas de validación por tipo de documento
const DOC_RULES: Record<string, { 
  label: string; 
  maxLength: number; 
  hint: string; 
  example: string;
  onlyNumbers: boolean; 
  minLength?: number;
  pattern?: RegExp;
}> = {
  DNI: { 
    label: 'DNI', 
    maxLength: 8, 
    hint: 'Documento Nacional de Identidad',
    example: 'Ejemplo: 61296803',
    onlyNumbers: true 
  },
  CE: { 
    label: 'Carné de Extranjería', 
    maxLength: 9, 
    hint: 'Carné de Extranjería',
    example: 'Ejemplo: 001234567',
    onlyNumbers: true 
  },
  RUC: { 
    label: 'RUC', 
    maxLength: 11, 
    hint: 'Registro Único de Contribuyentes',
    example: 'Ejemplo: 20567123456',
    onlyNumbers: true 
  },
  PASSPORT: { 
    label: 'Pasaporte', 
    maxLength: 12, 
    hint: 'Pasaporte internacional',
    example: 'Ejemplo: A12345678',
    onlyNumbers: false, 
    minLength: 5 
  },
  NIT: { 
    label: 'NIT', 
    maxLength: 15, 
    hint: 'Número de Identificación Tributaria',
    example: 'Ejemplo: 900123456 (Colombia), 123456789 (Bolivia)',
    onlyNumbers: false 
  },
  RFC: { 
    label: 'RFC', 
    maxLength: 13, 
    hint: 'Registro Federal de Contribuyentes',
    example: 'Ejemplo: XAXX010101000 (México)',
    onlyNumbers: false 
  },
  CUIT: { 
    label: 'CUIT', 
    maxLength: 13, 
    hint: 'Clave Única de Identificación Tributaria',
    example: 'Ejemplo: 20-30712345-8 o 30712345678 (Argentina)',
    onlyNumbers: false 
  },
  RUT: { 
    label: 'RUT', 
    maxLength: 12, 
    hint: 'Rol Único Tributario',
    example: 'Ejemplo: 12.345.678-9 o 12345678-9 (Chile)',
    onlyNumbers: false 
  },
  CED: { 
    label: 'Cédula', 
    maxLength: 15, 
    hint: 'Número de cédula',
    example: 'Ejemplo: 110123456 (Costa Rica)',
    onlyNumbers: false 
  },
  RIF: { 
    label: 'RIF', 
    maxLength: 10, 
    hint: 'Registro de Información Fiscal',
    example: 'Ejemplo: J-30123456-7 (Venezuela)',
    onlyNumbers: false 
  },
  RTN: { 
    label: 'RTN', 
    maxLength: 14, 
    hint: 'Registro Tributario Nacional',
    example: 'Ejemplo: 0801-1234-567890 (Honduras)',
    onlyNumbers: false 
  },
  OTHER: { 
    label: 'Otro', 
    maxLength: 20, 
    hint: 'Otro tipo de documento',
    example: 'Ingrese el número tal como aparece en el documento',
    onlyNumbers: false 
  },
};

// Reglas de teléfono por país - con validación estricta de dígitos
const PHONE_RULES: Record<string, {
  minLength: number;
  maxLength: number;
  hint: string;
  example: string;
}> = {
  'Perú': {
    minLength: 9,
    maxLength: 9,
    hint: 'Número de teléfono peruano (9 dígitos)',
    example: 'Ejemplo: 987654321',
  },
  'Ecuador': {
    minLength: 9,
    maxLength: 10,
    hint: 'Número de teléfono ecuatoriano (9-10 dígitos)',
    example: 'Ejemplo: 223456789 o 0223456789',
  },
  'Colombia': {
    minLength: 10,
    maxLength: 10,
    hint: 'Número de teléfono colombiano (10 dígitos)',
    example: 'Ejemplo: 3101234567',
  },
  'México': {
    minLength: 10,
    maxLength: 10,
    hint: 'Número de teléfono mexicano (10 dígitos)',
    example: 'Ejemplo: 5512345678',
  },
  'Argentina': {
    minLength: 10,
    maxLength: 11,
    hint: 'Número de teléfono argentino (10-11 dígitos)',
    example: 'Ejemplo: 1145678901 o 01145678901',
  },
  'Chile': {
    minLength: 9,
    maxLength: 9,
    hint: 'Número de teléfono chileno (9 dígitos)',
    example: 'Ejemplo: 223456789',
  },
  'Bolivia': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono boliviano (8 dígitos)',
    example: 'Ejemplo: 22123456',
  },
  'Paraguay': {
    minLength: 9,
    maxLength: 9,
    hint: 'Número de teléfono paraguayo (9 dígitos)',
    example: 'Ejemplo: 212345678',
  },
  'Uruguay': {
    minLength: 8,
    maxLength: 9,
    hint: 'Número de teléfono uruguayo (8-9 dígitos)',
    example: 'Ejemplo: 29012345 o 099012345',
  },
  'Venezuela': {
    minLength: 10,
    maxLength: 11,
    hint: 'Número de teléfono venezolano (10-11 dígitos)',
    example: 'Ejemplo: 2129876543',
  },
  'Panamá': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono panameño (8 dígitos)',
    example: 'Ejemplo: 62345678',
  },
  'Costa Rica': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono costarricense (8 dígitos)',
    example: 'Ejemplo: 22345678',
  },
  'Guatemala': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono guatemalteco (8 dígitos)',
    example: 'Ejemplo: 23456789',
  },
  'Honduras': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono hondureño (8 dígitos)',
    example: 'Ejemplo: 22345678',
  },
  'El Salvador': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono salvadoreño (8 dígitos)',
    example: 'Ejemplo: 22456789',
  },
  'Brasil': {
    minLength: 10,
    maxLength: 11,
    hint: 'Número de teléfono brasileño (10-11 dígitos)',
    example: 'Ejemplo: 1198765432 o 11987654321',
  },
  'Nicaragua': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono nicaragüense (8 dígitos)',
    example: 'Ejemplo: 22345678',
  },
  'República Dominicana': {
    minLength: 10,
    maxLength: 10,
    hint: 'Número de teléfono dominicano (10 dígitos)',
    example: 'Ejemplo: 8092345678',
  },
  'Cuba': {
    minLength: 8,
    maxLength: 8,
    hint: 'Número de teléfono cubano (8 dígitos)',
    example: 'Ejemplo: 72345678',
  },
  'Puerto Rico': {
    minLength: 10,
    maxLength: 10,
    hint: 'Número de teléfono de Puerto Rico (10 dígitos)',
    example: 'Ejemplo: 7872345678',
  },
  'España': {
    minLength: 9,
    maxLength: 9,
    hint: 'Número de teléfono español (9 dígitos)',
    example: 'Ejemplo: 912345678',
  },
  'Estados Unidos': {
    minLength: 10,
    maxLength: 10,
    hint: 'Número de teléfono estadounidense (10 dígitos)',
    example: 'Ejemplo: 2025550123',
  },
  'Otro': {
    minLength: 9,
    maxLength: 15,
    hint: 'Número de teléfono internacional (9-15 dígitos)',
    example: 'Ingrese solo dígitos del número local',
  },
};

const EMPTY_FORM: CustomerInput = {
  code: CODE_PREFIX,
  businessName: '',
  ruc: '',
  documentType: 'DNI',
  documentNumber: '',
  country: 'Perú',
  city: '',
  address: '',
  phone: '',
  email: '',
  primaryContact: '',
  customerType: 'DISTRIBUTOR',
};

const DOCUMENT_TYPES = [
  { value: 'DNI', label: 'DNI' },
  { value: 'RUC', label: 'RUC' },
  { value: 'CE', label: 'Carné de Extranjería' },
  { value: 'PASSPORT', label: 'Pasaporte' },
  { value: 'NIT', label: 'NIT' },
  { value: 'RFC', label: 'RFC' },
  { value: 'CUIT', label: 'CUIT' },
  { value: 'RUT', label: 'RUT' },
  { value: 'CED', label: 'Cédula' },
  { value: 'RIF', label: 'RIF' },
  { value: 'RTN', label: 'RTN' },
  { value: 'OTHER', label: 'Otro' },
];

const CUSTOMER_TYPES = [
  { value: 'DISTRIBUTOR', label: 'Distribuidor' },
  { value: 'FARMACY', label: 'Farmacia' },
  { value: 'STORE', label: 'Tienda' },
  { value: 'OTHER', label: 'Otro' },
];

const COUNTRIES = [
  { value: 'Perú', label: '🇵🇪 Perú' },
  { value: 'Colombia', label: '🇨🇴 Colombia' },
  { value: 'México', label: '🇲🇽 México' },
  { value: 'Argentina', label: '🇦🇷 Argentina' },
  { value: 'Chile', label: '🇨🇱 Chile' },
  { value: 'Ecuador', label: '🇪🇨 Ecuador' },
  { value: 'Bolivia', label: '🇧🇴 Bolivia' },
  { value: 'Brasil', label: '🇧🇷 Brasil' },
  { value: 'Paraguay', label: '🇵🇾 Paraguay' },
  { value: 'Uruguay', label: '🇺🇾 Uruguay' },
  { value: 'Venezuela', label: '🇻🇪 Venezuela' },
  { value: 'Panamá', label: '🇵🇦 Panamá' },
  { value: 'Costa Rica', label: '🇨🇷 Costa Rica' },
  { value: 'Guatemala', label: '🇬🇹 Guatemala' },
  { value: 'Honduras', label: '🇭🇳 Honduras' },
  { value: 'El Salvador', label: '🇸🇻 El Salvador' },
  { value: 'Nicaragua', label: '🇳🇮 Nicaragua' },
  { value: 'República Dominicana', label: '🇩🇴 República Dominicana' },
  { value: 'Cuba', label: '🇨🇺 Cuba' },
  { value: 'Puerto Rico', label: '🇵🇷 Puerto Rico' },
  { value: 'España', label: '🇪🇸 España' },
  { value: 'Estados Unidos', label: '🇺🇸 Estados Unidos' },
  { value: 'Otro', label: '🌎 Otro' },
];

type FormErrors = Partial<Record<keyof CustomerInput, string>>;

export default function ClientsScreen() {
  const {
    items,
    loading,
    error,
    refetch,
    create,
    update,
  } = useCrudResource<Customer, CustomerInput>({
    label: 'clientes',
    list: customerService.getAll,
    create: customerService.create,
    update: customerService.update,
  });

  const [filter, setFilter] = useState<StatusFilter>('ACTIVE');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerInput>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ item: Customer; restore: boolean } | null>(null);
  const [toggling, setToggling] = useState(false);

  const {
    deactivate,
    restore,
    pendingId,
  } = useSoftDelete({
    // El backend de clientes tiene las rutas cruzadas: DELETE desactiva y
    // PATCH /{id}/restaurar reactiva. El servicio ya lo resuelve.
    deactivate: (id) => customerService.deactivate(id),
    restore: (id) => customerService.restore(id),
    refetch,
  });

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      const active = isCustomerActive(item);
      if (filter === 'ACTIVE' && !active) return false;
      if (filter === 'INACTIVE' && active) return false;
      if (!needle) return true;
      return [item.businessName, item.code, item.ruc, item.primaryContact, item.email]
        .filter((v): v is string => typeof v === 'string')
        .some((v) => v.toLowerCase().includes(needle));
    });
  }, [items, filter, query]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, code: CODE_PREFIX });
    setFormErrors({});
    setFormError(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((item: Customer) => {
    setEditing(item);
    setForm({
      code: item.code ?? '',
      businessName: item.businessName ?? '',
      ruc: item.ruc ?? '',
      documentType: item.documentType ?? 'DNI',
      documentNumber: item.documentNumber ?? '',
      country: item.country ?? 'Perú',
      city: item.city ?? '',
      address: item.address ?? '',
      phone: item.phone ?? '',
      email: item.email ?? '',
      primaryContact: item.primaryContact ?? '',
      customerType: item.customerType ?? 'DISTRIBUTOR',
    });
    setFormErrors({});
    setFormError(null);
    setFormOpen(true);
  }, []);

  const validate = useCallback((values: CustomerInput): FormErrors => {
    const errors: FormErrors = {};

    // Código: solo alfanumérico después del prefijo CLI-
    const codeValue = values.code.trim();
    if (!codeValue || codeValue === CODE_PREFIX) {
      errors.code = 'Ingresa el número después de CLI- (ej: CLI-001).';
    } else if (!codeValue.startsWith(CODE_PREFIX)) {
      errors.code = 'El código debe empezar con CLI-.';
    } else if (!/^[A-Z0-9]+$/.test(codeValue.slice(CODE_PREFIX.length))) {
      errors.code = 'El código solo puede tener letras y números (sin espacios ni símbolos).';
    } else if (
      !editing &&
      items.some((c) => c.code?.toLowerCase() === codeValue.toLowerCase())
    ) {
      errors.code = 'Este código ya está registrado, prueba con otro.';
    }

    // Razón social: obligatoria, solo letras, números, espacios y signos básicos
    const businessNameValue = values.businessName.trim();
    if (!businessNameValue) {
      errors.businessName = 'La razón social es obligatoria.';
    } else if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s\-&.,()0-9]+$/.test(businessNameValue)) {
      errors.businessName = 'La razón social solo puede contener letras, números y caracteres básicos.';
    }

    // El RUC sólo es obligatorio para clientes peruanos con documento RUC.
    // Los clientes internacionales pueden registrarse con su documento local sin RUC.
    const rucValue = values.ruc.trim();
    const isPeru = values.country === 'Perú';
    const requiresRuc = isPeru && values.documentType === 'RUC';
    
    if (requiresRuc && !rucValue) {
      errors.ruc = 'El RUC es obligatorio para clientes peruanos con tipo de documento RUC.';
    } else if (rucValue) {
      // Validar formato solo si se ingresó un RUC
      if (!/^\d+$/.test(rucValue)) {
        errors.ruc = 'El RUC solo puede contener números.';
      } else if (rucValue.length !== 11) {
        errors.ruc = `El RUC debe tener 11 dígitos (tiene ${rucValue.length}).`;
      } else if (!rucValue.startsWith('10') && !rucValue.startsWith('20')) {
        errors.ruc = 'El RUC debe empezar con 10 (persona natural) o 20 (empresa).';
      }
    }

    // Número de documento: reglas según tipo
    const docNumber = values.documentNumber.trim();
    const docRule = DOC_RULES[values.documentType];
    if (!docNumber) {
      errors.documentNumber = 'El número de documento es obligatorio.';
    } else if (values.documentType === 'PASSPORT') {
      // Pasaporte: alfanumérico, entre 5 y 12 caracteres
      if (!/^[A-Za-z0-9]+$/.test(docNumber)) {
        errors.documentNumber = 'El pasaporte solo puede contener letras y números.';
      } else if (docNumber.length < 5) {
        errors.documentNumber = `El pasaporte debe tener al menos 5 caracteres (tiene ${docNumber.length}).`;
      } else if (docNumber.length > 12) {
        errors.documentNumber = `El pasaporte no puede superar 12 caracteres (tiene ${docNumber.length}).`;
      }
    } else {
      // DNI, CE, RUC: solo números con longitud exacta
      if (!/^\d+$/.test(docNumber)) {
        errors.documentNumber = `El ${docRule?.label ?? 'documento'} solo puede contener números.`;
      } else if (docRule && docNumber.length !== docRule.maxLength) {
        errors.documentNumber = `El ${docRule.label} debe tener exactamente ${docRule.maxLength} dígitos (tiene ${docNumber.length}).`;
      }
    }

    // País: obligatorio, solo letras y espacios
    const countryValue = values.country.trim();
    if (!countryValue) {
      errors.country = 'El país es obligatorio.';
    } else if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/.test(countryValue)) {
      errors.country = 'El país solo puede contener letras.';
    }

    // Ciudad: solo letras y espacios si se ingresa
    if (values.city.trim() && !/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/.test(values.city.trim())) {
      errors.city = 'La ciudad solo puede contener letras.';
    }

    // Teléfono: solo números si se ingresa, debe coincidir con rango del país
    if (values.phone.trim()) {
      if (!/^\d+$/.test(values.phone.trim())) {
        errors.phone = 'El teléfono solo puede contener números.';
      } else {
        const phoneRules = PHONE_RULES[values.country];
        const phoneLength = values.phone.trim().length;
        if (phoneRules) {
          if (phoneLength < phoneRules.minLength || phoneLength > phoneRules.maxLength) {
            if (phoneRules.minLength === phoneRules.maxLength) {
              errors.phone = `El teléfono debe tener exactamente ${phoneRules.minLength} dígitos (tiene ${phoneLength}).`;
            } else {
              errors.phone = `El teléfono debe tener entre ${phoneRules.minLength} y ${phoneRules.maxLength} dígitos (tiene ${phoneLength}).`;
            }
          }
        }
      }
    }

    // Contacto principal: solo letras y espacios si se ingresa
    if (values.primaryContact.trim() && !/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/.test(values.primaryContact.trim())) {
      errors.primaryContact = 'El contacto solo puede contener letras.';
    }

    // Email: obligatorio tener @ y dominio con punto
    if (values.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
        errors.email = 'El correo debe tener el formato usuario@dominio.com';
      }
    }

    return errors;
  }, [items, editing]);

  const submit = useCallback(async () => {
    if (saving) return;
    const errors = validate(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setFormError(null);
    try {
      const result = editing ? await update(editing.id, form) : await create(form);
      if (result.success) {
        setFormOpen(false);
        setEditing(null);
      } else {
        setFormError(result.error ?? 'No se pudo guardar el cliente.');
      }
    } finally {
      setSaving(false);
    }
  }, [saving, form, validate, editing, update, create]);

  const confirmToggle = useCallback(async () => {
    if (!confirm) return;
    setToggling(true);
    try {
      const result = confirm.restore
        ? await restore(confirm.item.id)
        : await deactivate(confirm.item.id);
      if (result.success) setConfirm(null);
      else if (result.error) setFormError(result.error);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Error al cambiar estado.');
    } finally {
      setToggling(false);
    }
  }, [confirm, restore, deactivate]);

  const activeCount = items.filter(isCustomerActive).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.body}>
        <AppHeader
          title="Clientes"
          subtitle={`${activeCount} activos de ${items.length} registrados`}
          onRefresh={refetch}
          loading={loading}
          onAdd={openCreate}
          rightActions={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <ExportButton format="PDF" entityName="Clientes" data={visible} disabled={visible.length === 0} />
              <ExportButton format="EXCEL" entityName="Clientes" data={visible} disabled={visible.length === 0} />
              <ExportButton format="CSV" entityName="Clientes" data={visible} disabled={visible.length === 0} />
              <ImportButton entityName="Clientes" />
            </View>
          }
        />

        <AppInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar por razón social, RUC o contacto"
          returnKeyType="search"
          clearButtonMode="while-editing"
          containerStyle={styles.search}
        />

        <FilterTabs
          tabs={[
            { value: 'ACTIVE', label: 'Activos' },
            { value: 'INACTIVE', label: 'Inactivos' },
            { value: 'ALL', label: 'Todos' },
          ]}
          selected={filter}
          onSelect={(v) => setFilter(v as StatusFilter)}
        />

        {formError && !formOpen ? (
          <View style={styles.bannerWrap}>
            <ErrorBanner message={formError} />
          </View>
        ) : null}
        {error ? (
          <View style={styles.bannerWrap}>
            <ErrorBanner message={error} />
          </View>
        ) : null}

        {loading ? (
          <View style={styles.list}>
            <SkeletonCard height={140} count={4} />
          </View>
        ) : visible.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title="Sin clientes"
            subtitle={
              items.length === 0
                ? 'Registra el primer cliente para poder crear pedidos.'
                : 'No hay resultados para el filtro o la búsqueda actual.'
            }
          />
        ) : (
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {visible.map((item) => (
              <CustomerCard
                key={item.id}
                item={item}
                busy={pendingId === item.id}
                onEdit={() => openEdit(item)}
                onToggle={() =>
                  // fix: restore=true solo cuando el cliente está INACTIVO (queremos reactivarlo)
                  setConfirm({ item, restore: !isCustomerActive(item) })
                }
              />
            ))}
          </ScrollView>
        )}
      </View>
    </KeyboardAvoidingView>

      <BottomSheetModal
        visible={formOpen}
        title={editing ? 'Editar cliente' : 'Nuevo cliente'}
        onClose={() => setFormOpen(false)}
      >
        {formError ? <ErrorBanner message={formError} /> : null}

        {/* PAÍS: Primero, establece el contexto para todo lo demás */}
        <SelectField
          label="País"
          required
          value={form.country}
          onChange={(v) => setForm((f) => ({ ...f, country: v }))}
          options={COUNTRIES}
          error={formErrors.country}
          placeholder="Selecciona el país"
        />

        <AppInput
          label="Código"
          required
          value={form.code}
          onChangeText={(v) => {
            // El prefijo CLI- no se puede borrar
            if (!v.startsWith(CODE_PREFIX)) {
              setForm((f) => ({ ...f, code: CODE_PREFIX }));
            } else {
              // Sufijo: solo letras y números (sin espacios ni símbolos)
              const suffix = v.slice(CODE_PREFIX.length).replace(/[^A-Z0-9]/gi, '').toUpperCase();
              setForm((f) => ({ ...f, code: CODE_PREFIX + suffix }));
            }
          }}
          error={formErrors.code}
          autoCapitalize="characters"
          placeholder="CLI-001"
          hint="El prefijo CLI- se agrega automáticamente. Solo letras y números."
        />
        <AppInput
          label="Razón social o nombre de la empresa"
          required
          value={form.businessName}
          onChangeText={(v) => {
            // Letras, números, espacios y signos básicos de razón social
            const clean = v.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s\-&.,()0-9]/g, '');
            setForm((f) => ({ ...f, businessName: clean }));
          }}
          error={formErrors.businessName}
          hint="Solo letras, números y caracteres básicos."
        />
        <AppInput
          label="RUC"
          required={form.country === 'Perú' && form.documentType === 'RUC'}
          value={form.ruc}
          onChangeText={(v) => {
            // Solo números, máximo 11 dígitos
            const clean = v.replace(/\D/g, '').slice(0, 11);
            setForm((f) => ({ ...f, ruc: clean }));
          }}
          error={formErrors.ruc}
          keyboardType="number-pad"
          maxLength={11}
          hint="Opcional. Obligatorio solo para clientes peruanos con tipo de documento RUC."
        />
        <SelectField
          label="Tipo de documento"
          required
          value={form.documentType}
          options={DOCUMENT_TYPES}
          onChange={(v) => setForm((f) => ({ ...f, documentType: v, documentNumber: '' }))}
        />
        <AppInput
          label="Número de documento"
          required
          value={form.documentNumber}
          onChangeText={(v) => {
            const rule = DOC_RULES[form.documentType];
            let clean = v;
            if (rule?.onlyNumbers) {
              clean = v.replace(/\D/g, '');
            } else if (form.documentType === 'PASSPORT') {
              clean = v.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
            }
            clean = clean.slice(0, rule?.maxLength ?? 20);
            setForm((f) => ({ ...f, documentNumber: clean }));
          }}
          error={formErrors.documentNumber}
          keyboardType={DOC_RULES[form.documentType]?.onlyNumbers ? 'number-pad' : 'default'}
          maxLength={DOC_RULES[form.documentType]?.maxLength ?? 20}
          hint={`${DOC_RULES[form.documentType]?.hint}\n${DOC_RULES[form.documentType]?.example}`}
          autoCapitalize={form.documentType === 'PASSPORT' || form.documentType === 'RFC' ? 'characters' : 'none'}
        />
        
        <AppInput
          label="Ciudad"
          value={form.city}
          onChangeText={(v) => {
            // Solo letras y espacios
            const clean = v.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, '');
            setForm((f) => ({ ...f, city: clean }));
          }}
          error={formErrors.city}
          hint="Solo letras."
        />
        <AppInput
          label="Dirección"
          value={form.address}
          onChangeText={(v) => setForm((f) => ({ ...f, address: v }))}
        />
        <AppInput
          label="Teléfono"
          value={form.phone}
          onChangeText={(v) => {
            // Solo números, respeta el máximo del país
            const phoneRules = PHONE_RULES[form.country];
            const maxForCountry = phoneRules?.maxLength ?? 15;
            const clean = v.replace(/\D/g, '').slice(0, maxForCountry);
            setForm((f) => ({ ...f, phone: clean }));
          }}
          error={formErrors.phone}
          keyboardType="phone-pad"
          maxLength={PHONE_RULES[form.country]?.maxLength ?? 15}
          hint={`${PHONE_RULES[form.country]?.hint}\n${PHONE_RULES[form.country]?.example}`}
        />
        <AppInput
          label="Correo"
          value={form.email}
          onChangeText={(v) => setForm((f) => ({ ...f, email: v.trim() }))}
          keyboardType="email-address"
          autoCapitalize="none"
          error={formErrors.email}
          hint="Ejemplo: nombre@empresa.com"
        />
        <AppInput
          label="Contacto principal"
          value={form.primaryContact}
          onChangeText={(v) => {
            // Solo letras y espacios
            const clean = v.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, '');
            setForm((f) => ({ ...f, primaryContact: clean }));
          }}
          error={formErrors.primaryContact}
          hint="Solo letras."
        />
        <SelectField
          label="Tipo de cliente"
          value={form.customerType}
          options={CUSTOMER_TYPES}
          onChange={(v) => setForm((f) => ({ ...f, customerType: v }))}
        />

        <AppButton
          label={editing ? 'Guardar cambios' : 'Crear cliente'}
          onPress={submit}
          loading={saving}
          disabled={saving}
          fullWidth
          style={styles.submit}
        />
      </BottomSheetModal>

      <ConfirmDialog
        visible={confirm !== null}
        title={confirm?.restore ? 'Reactivar cliente' : 'Desactivar cliente'}
        message={
          confirm?.restore
            ? `${confirm.item.businessName ?? 'Este cliente'} volverá a estado activo y podrá recibir pedidos.`
            : `${confirm?.item.businessName ?? 'Este cliente'} pasará a estado I. No se puede asignar a pedidos nuevos mientras esté inactivo, pero su historial se conserva.`
        }
        confirmLabel={confirm?.restore ? 'Reactivar' : 'Desactivar'}
        tone={confirm?.restore ? 'default' : 'danger'}
        loading={toggling}
        onConfirm={confirmToggle}
        onCancel={() => setConfirm(null)}
      />
    </SafeAreaView>
  );
}

function CustomerCard({
  item,
  busy,
  onEdit,
  onToggle,
}: {
  item: Customer;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
}) {
  const active = isCustomerActive(item);

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardTitleBlock}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.businessName ?? 'Sin razón social'}
          </Text>
          <Text style={styles.cardSubtitle} numberOfLines={1}>
            {item.code ?? 'Sin código'} · RUC {item.ruc?.trim() || '—'}
          </Text>
        </View>
        {/* El backend nunca escribe `active`; la fuente de verdad es `state`. */}
        <CustomerStateBadge state={item.state} />
      </View>

      <View style={styles.chips}>
        {item.customerType ? <Badge label={item.customerType} tone="info" /> : null}
        {item.city ? <Badge label={item.city} tone="neutral" /> : null}
        {item.email ? <Badge label={item.email} tone="neutral" /> : null}
      </View>

      <View style={styles.meta}>
        <Meta label="Documento" value={`${item.documentType ?? '—'} ${item.documentNumber ?? ''}`.trim()} />
        <Meta label="Teléfono" value={item.phone ?? '—'} />
        <Meta label="Contacto" value={item.primaryContact ?? '—'} />
        <Meta label="Alta" value={formatDate(item.createdAt)} />
      </View>

      <View style={styles.cardActions}>
        <AppButton label="Editar" onPress={onEdit} variant="ghost" style={styles.cardAction} />
        <AppButton
          label={active ? 'Desactivar' : 'Reactivar'}
          onPress={onToggle}
          variant="ghost"
          disabled={busy}
          style={styles.cardAction}
          textStyle={active ? styles.dangerText : undefined}
        />
      </View>
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, padding: spacing.lg },
  search: { marginBottom: spacing.md },
  bannerWrap: { marginTop: spacing.md },
  list: { flex: 1, marginTop: spacing.lg },
  listContent: { gap: spacing.md, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  cardTitleBlock: { flex: 1 },
  cardTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.textPrimary },
  cardSubtitle: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.md },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: spacing.md,
  },
  metaItem: { minWidth: '40%', flexGrow: 1 },
  metaLabel: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metaValue: { fontSize: fontSize.sm, color: colors.textPrimary, marginTop: 1 },
  cardActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  cardAction: { flex: 1, minHeight: 38, paddingVertical: spacing.sm },
  dangerText: { color: colors.error },
  submit: { marginTop: spacing.sm },
});
