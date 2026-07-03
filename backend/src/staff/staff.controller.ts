import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtGuard, JwtPayload } from '../auth/guards/jwt.guard';
import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';

type AuthRequest = Request & { user: JwtPayload };

@UseGuards(JwtGuard)
@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  findAll() {
    return this.staffService.findAll();
  }

  // NOTE: 'performance' route must be declared before ':id' to avoid param collision
  @Get('performance')
  getAllPerformance() {
    return this.staffService.getAllPerformance();
  }

  @Get(':id/performance')
  getPerformance(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.getPerformance(id);
  }

  @Post()
  create(@Body() dto: CreateStaffDto, @Req() req: Request) {
    return this.staffService.create(dto, (req as AuthRequest).user.sub);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStaffDto,
    @Req() req: Request,
  ) {
    return this.staffService.update(id, dto, (req as AuthRequest).user.sub);
  }

  @Patch(':id/suspend')
  suspend(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return this.staffService.suspend(id, (req as AuthRequest).user.sub);
  }

  @Patch(':id/restore')
  restore(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return this.staffService.restore(id, (req as AuthRequest).user.sub);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return this.staffService.remove(id, (req as AuthRequest).user.sub);
  }
}
