import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';

/** Restrict route access to users whose role is included in `roles`. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
