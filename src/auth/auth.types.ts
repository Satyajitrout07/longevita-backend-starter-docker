import { UserRole } from '@prisma/client';
import { Request } from 'express';

export type JwtUserPayload = {
  sub: string;
  email: string;
  role: UserRole;
};

export type AuthenticatedRequest = Request & {
  user: JwtUserPayload;
};
