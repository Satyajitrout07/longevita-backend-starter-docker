import { Injectable, NotFoundException } from '@nestjs/common';
import { BiomarkerReading, BiomarkerType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { BmiResult, bmiForReading } from './bmi.util';
import { CreateBiomarkerReadingDto } from './dto/create-biomarker-reading.dto';
import { ListBiomarkerReadingsDto } from './dto/list-biomarker-readings.dto';

@Injectable()
export class BiomarkersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async create(userId: string, dto: CreateBiomarkerReadingDto) {
    const { data: user } = await this.usersService.getProfile(userId);

    const reading = await this.prisma.biomarkerReading.create({
      data: {
        userId,
        type: dto.metric as BiomarkerType,
        value: dto.value,
        secondaryValue:
          dto.metric === 'BLOOD_PRESSURE' ? (dto.valueSecondary ?? null) : null,
        unit: dto.unit,
        recordedAt: dto.recordedAt ? new Date(dto.recordedAt) : new Date(),
        source: 'Manual',
        notes: dto.note?.trim() ? dto.note.trim() : null,
      },
    });

    return {
      success: true,
      message: 'Biomarker reading recorded successfully',
      data: this.toReading(reading, user.heightCm),
    };
  }

  async list(userId: string, query: ListBiomarkerReadingsDto) {
    const { data: user } = await this.usersService.getProfile(userId);

    const readings = await this.prisma.biomarkerReading.findMany({
      where: {
        userId,
        ...(query.metric ? { type: query.metric as BiomarkerType } : {}),
      },
      orderBy: { recordedAt: 'desc' },
      take: query.limit ?? 20,
    });

    return {
      success: true,
      data: readings.map((reading) => this.toReading(reading, user.heightCm)),
    };
  }

  async getById(userId: string, id: string) {
    const { data: user } = await this.usersService.getProfile(userId);

    const reading = await this.prisma.biomarkerReading.findFirst({
      where: { id, userId },
    });

    if (!reading) {
      throw new NotFoundException('Biomarker reading not found');
    }

    return {
      success: true,
      data: this.toReading(reading, user.heightCm),
    };
  }

  private toReading(
    reading: BiomarkerReading,
    heightCm: number | null,
  ): BiomarkerReadingResponse {
    return {
      id: reading.id,
      userId: reading.userId,
      metric: reading.type,
      value: reading.value,
      valueSecondary: reading.secondaryValue,
      unit: reading.unit,
      recordedAt: reading.recordedAt,
      note: reading.notes,
      createdAt: reading.createdAt,
      ...bmiForReading(reading.type, reading.value, heightCm),
    };
  }
}

type BiomarkerReadingResponse = {
  id: string;
  userId: string;
  metric: BiomarkerReading['type'];
  value: number;
  valueSecondary: number | null;
  unit: string;
  recordedAt: Date;
  note: string | null;
  createdAt: Date;
} & BmiResult;
