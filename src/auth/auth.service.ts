
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // REGISTER USER
  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      throw new ConflictException(
        'An account with this email already exists',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        name: dto.fullName.trim(),
        email,
        passwordHash,
        role: 'MEMBER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      message: 'Registration successful',
      data: {
        user: {
          ...user,
          fullName: user.name,
        },
        accessToken: await this.signToken(user),
      },
    };
  }

  // LOGIN USER
  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (
      !user ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        'This account is disabled',
      );
    }

    const safeUser = {
      id: user.id,
      fullName: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    return {
      success: true,
      message: 'Login successful',
      data: {
        user: safeUser,
        accessToken: await this.signToken(user),
      },
    };
  }

  // GET USER PROFILE
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        'User is unavailable',
      );
    }

    return {
      success: true,
      data: {
        ...user,
        fullName: user.name,
      },
    };
  }

  // GENERATE JWT TOKEN
  private signToken(user: {
    id: string;
    email: string;
    role: string;
  }) {
    return this.jwt.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
      },
      {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
      },
    );
  }
}
