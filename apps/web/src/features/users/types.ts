import type { ModuleCode, ModuleRole } from '@cogent/shared';
import type { NewEmployee } from './schemas';

export interface RolesCatalogue {
  modules: Array<{ code: ModuleCode; label: string }>;
  roles: Array<{ id: number; name: string }>;
  assignable: Record<ModuleCode, Array<{ name: string; code: string }>>;
}

export interface HrmsEmployeeOption {
  id: number;
  code: string;
  name: string;
  email: string | null;
  hasLogin: boolean;
}

interface Option {
  id: number;
  name: string;
}

export interface EmployeeFormOptions {
  manpowerTypes: Option[];
  departments: Option[];
  designations: Array<Option & { departmentId: number | null }>;
  workLocations: Option[];
  shifts: Option[];
}

export interface UserListQuery {
  q?: string;
  module?: ModuleCode | '';
  active?: 'true' | 'false' | '';
  page: number;
  pageSize: number;
}

export interface CreateUserBody {
  email: string;
  username?: string | null;
  fullName: string;
  mobile?: string | null;
  roles: ModuleRole[];
  hrmsEmployeeId?: number | null;
  newEmployee?: NewEmployee | null;
}

export type UpdateUserBody = Partial<{ fullName: string; mobile: string | null; username: string | null; isActive: boolean }>;
