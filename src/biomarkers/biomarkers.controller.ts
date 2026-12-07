import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BiomarkersService } from './biomarkers.service';
import { CreateBiomarkerReadingDto } from './dto/create-biomarker-reading.dto';
import { ListBiomarkerReadingsDto } from './dto/list-biomarker-readings.dto';

type AuthenticatedRequest = Request & {
  user: { sub: string; email: string; role: string };
};

@ApiTags('Biomarkers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('biomarkers')
export class BiomarkersController {
  constructor(private readonly biomarkersService: BiomarkersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Record a health biomarker reading for the current user' })
  @ApiResponse({ status: 201, description: 'Reading recorded successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBiomarkerReadingDto,
  ) {
    return this.biomarkersService.create(req.user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Read the current user biomarker log, newest first' })
  @ApiResponse({ status: 200, description: 'Biomarker log retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  list(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListBiomarkerReadingsDto,
  ) {
    return this.biomarkersService.list(req.user.sub, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one biomarker reading owned by the current user' })
  @ApiResponse({ status: 200, description: 'Reading retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Reading not found' })
  getById(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.biomarkersService.getById(req.user.sub, id);
  }
}
