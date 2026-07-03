import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { StaffRepository } from './staff.repository';
import { MailService } from '../mail/mail.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { StatusGateway } from '../status/status.gateway';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';

@Injectable()
export class StaffService {
  private readonly logger = new Logger(StaffService.name);

  constructor(
    private readonly staffRepo: StaffRepository,
    private readonly mail: MailService,
    private readonly audit: AuditLogService,
    private readonly statusGateway: StatusGateway,
  ) {}

  async findAll() {
    return this.staffRepo.findAll();
  }

  async create(dto: CreateStaffDto, actorId: number) {
    const email = dto.email.toLowerCase();

    const existing = await this.staffRepo.findByEmail(email);

    this.logger.log(
      `create: email=${email} existing=${JSON.stringify(existing)}`,
    );

    if (existing && !existing.isDeleted) {
      throw new ConflictException(`Email "${dto.email}" is already in use.`);
    }

    const tempPassword = randomBytes(9).toString('base64url').slice(0, 12);
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    if (existing?.isDeleted) {
      const user = await this.staffRepo.reactivate(existing.id, {
        name: dto.name,
        role: dto.role,
        phone: dto.phone ?? null,
        kitchenSection:
          dto.role === 'CHEF' ? (dto.kitchenSection ?? null) : null,
        passwordHash,
      });

      await Promise.all([
        this.mail.sendStaffWelcome(
          user.email,
          user.name,
          tempPassword,
          user.role,
          dto.kitchenSection,
        ),
        this.audit.log(
          actorId,
          'STAFF_RECREATED',
          `Reactivated staff #${user.id} — ${user.name} (${user.email})`,
        ),
      ]);

      return user;
    }

    const user = await this.staffRepo.create({
      name: dto.name,
      email,
      passwordHash,
      role: dto.role,
      phone: dto.phone,
      kitchenSection: dto.role === 'CHEF' ? (dto.kitchenSection ?? null) : null,
    });

    await Promise.all([
      this.mail.sendStaffWelcome(
        user.email,
        user.name,
        tempPassword,
        user.role,
        dto.kitchenSection,
      ),
      this.audit.log(
        actorId,
        'STAFF_CREATED',
        `Created ${user.role} #${user.id} — ${user.name} (${user.email})`,
      ),
    ]);

    return user;
  }

  async update(id: number, dto: UpdateStaffDto, actorId: number) {
    await this.assertExists(id);

    const updated = await this.staffRepo.update(id, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.role !== undefined && { role: dto.role }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.kitchenSection !== undefined && {
        kitchenSection: dto.kitchenSection,
      }),
      ...(dto.isOnline !== undefined && { isOnline: dto.isOnline }),
    });

    await this.audit.log(actorId, 'STAFF_UPDATED', `Updated staff #${id}`);
    return updated;
  }

  async suspend(id: number, actorId: number) {
    await this.assertExists(id);
    const user = await this.staffRepo.suspend(id);
    await this.audit.log(
      actorId,
      'STAFF_SUSPENDED',
      `Suspended staff #${id} — ${user.name}`,
    );
    this.statusGateway.emitToUser(id, 'account:suspended', { userId: id });
    return user;
  }

  async restore(id: number, actorId: number) {
    await this.assertExists(id);
    const user = await this.staffRepo.restore(id);
    await this.audit.log(
      actorId,
      'STAFF_RESTORED',
      `Restored staff #${id} — ${user.name}`,
    );
    return user;
  }

  async remove(id: number, actorId: number) {
    await this.assertExists(id);
    const deleted = await this.staffRepo.softDelete(id);
    this.logger.log(
      `remove: confirmed isDeleted=${deleted.isDeleted} for #${deleted.id} (${deleted.email})`,
    );
    await this.audit.log(actorId, 'STAFF_DELETED', `Soft-deleted staff #${id}`);
    return { success: true };
  }

  async getPerformance(chefId: number) {
    await this.assertExists(chefId);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const items = await this.staffRepo.findCompletedItemsToday(
      chefId,
      startOfDay,
    );

    if (!items.length) {
      return { chefId, completedItems: 0, avgPrepTimeSeconds: null };
    }

    const totalMs = items.reduce((sum, item) => {
      return sum + (item.readyAt!.getTime() - item.Order.createdAt.getTime());
    }, 0);

    return {
      chefId,
      completedItems: items.length,
      avgPrepTimeSeconds: Math.round(totalMs / items.length / 1000),
    };
  }

  async getAllPerformance() {
    const chefs = await this.staffRepo.findAllChefsWithName();

    return Promise.all(
      chefs.map(async (chef) => ({
        name: chef.name,
        ...(await this.getPerformance(chef.id)),
      })),
    );
  }

  private async assertExists(id: number): Promise<void> {
    const user = await this.staffRepo.findById(id);
    if (!user || user.isDeleted) {
      throw new NotFoundException(`Staff #${id} not found.`);
    }
  }
}
