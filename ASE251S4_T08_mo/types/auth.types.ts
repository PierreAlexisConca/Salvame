/**
 * Tipos de autenticación y sesión de usuario.
 */

export type UserRole =
  | 'ADMIN'
  | 'GERENTE'
  | 'OPERADOR'
  | 'SUPERVISOR'
  | 'TECHNICIAN'
  | 'LOGISTICS'
  | 'CERTIFICACIONES';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginPayload {
  username: string;
  password: string;
}
