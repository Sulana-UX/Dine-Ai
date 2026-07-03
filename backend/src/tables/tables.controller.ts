import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  HttpCode,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtGuard } from '../auth/guards/jwt.guard';
import type { JwtPayload } from '../auth/guards/jwt.guard';
import { CreateTableDto } from './dto/create-table.dto';
import { UpdateQrDto } from './dto/update-qr.dto';
import { TablesService } from './tables.service';

@UseGuards(JwtGuard)
@Controller('tables')
export class TablesController {
  constructor(private readonly tablesService: TablesService) {}

  // GET /api/v1/tables
  @Get()
  findAll() {
    return this.tablesService.findAll();
  }

  // GET /api/v1/tables/waiter-status
  // Returns every QR-enabled table with its live status (Table Overview).
  @Get('waiter-status')
  findWaiterStatus() {
    return this.tablesService.findWaiterStatus();
  }

  // GET /api/v1/tables/live-ops
  // Returns all tables with full per-item statuses and payment state for the manager view.
  @Get('live-ops')
  findLiveOpsStatus() {
    return this.tablesService.findLiveOpsStatus();
  }

  // GET /api/v1/tables/my-tables
  // Returns only the tables assigned to the authenticated waiter (My Orders view).
  @Get('my-tables')
  findMyTables(@Req() req: Request & { user: JwtPayload }) {
    return this.tablesService.findMyTables(req.user.sub);
  }

  // GET /api/v1/tables/completed?date=YYYY-MM-DD
  // Returns completed orders for the authenticated waiter on a given day
  // (defaults to today) — powers the Completed tab's date picker.
  @Get('completed')
  findCompleted(
    @Req() req: Request & { user: JwtPayload },
    @Query('date') date?: string,
  ) {
    return this.tablesService.findCompletedForWaiter(req.user.sub, date);
  }

  // POST /api/v1/tables
  @Post()
  create(@Body() dto: CreateTableDto) {
    return this.tablesService.create(dto);
  }

  // PATCH /api/v1/tables/:id/qr
  @Patch(':id/qr')
  updateQr(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateQrDto) {
    return this.tablesService.updateQr(id, dto);
  }

  // DELETE /api/v1/tables/:id
  @Delete(':id')
  deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.tablesService.deactivate(id);
  }

  // PATCH /api/v1/tables/items/:id/serve
  // Waiter confirms delivery of a single item.
  @Patch('items/:id/serve')
  @HttpCode(200)
  markItemServed(@Param('id', ParseIntPipe) id: number) {
    return this.tablesService.markItemServed(id);
  }

  // PATCH /api/v1/tables/:tableNumber/serve
  // Waiter confirms delivery — marks all READY items on the table as SERVED.
  @Patch(':tableNumber/serve')
  @HttpCode(200)
  markServed(@Param('tableNumber') tableNumber: string) {
    return this.tablesService.markTableServed(tableNumber);
  }

  // DELETE /api/v1/tables/:tableNumber/session
  // Manager removes an empty (SEATED, no orders) session to reset table to AVAILABLE.
  @Delete(':tableNumber/session')
  @HttpCode(200)
  clearSeatedTable(@Param('tableNumber') tableNumber: string) {
    return this.tablesService.clearSeatedTable(tableNumber);
  }
}
