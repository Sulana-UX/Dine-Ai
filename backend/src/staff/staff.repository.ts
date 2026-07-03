import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StaffRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.db.user.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        profilePic: true,
        kitchenSection: true,
        isOnline: true,
        isSuspended: true,
        currentQueueTime: true,
        createdAt: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.db.user.findUnique({
      where: { email },
      select: { id: true, isDeleted: true },
    });
  }

  async findById(id: number) {
    return this.prisma.db.user.findUnique({
      where: { id },
      select: { id: true, isDeleted: true },
    });
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: string;
    phone?: string | null;
    kitchenSection?: string | null;
  }) {
    return this.prisma.db.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role as never,
        phone: data.phone,
        kitchenSection: data.kitchenSection as never,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async reactivate(
    id: number,
    data: {
      name: string;
      role: string;
      phone?: string | null;
      kitchenSection?: string | null;
      passwordHash: string;
    },
  ) {
    return this.prisma.db.user.update({
      where: { id },
      data: {
        name: data.name,
        role: data.role as never,
        phone: data.phone ?? null,
        kitchenSection: (data.kitchenSection ?? null) as never,
        passwordHash: data.passwordHash,
        isDeleted: false,
        isSuspended: false,
        isOnline: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async update(
    id: number,
    data: {
      name?: string;
      role?: string;
      phone?: string;
      kitchenSection?: string | null;
      isOnline?: boolean;
    },
  ) {
    return this.prisma.db.user.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.role !== undefined && { role: data.role as never }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.kitchenSection !== undefined && {
          kitchenSection: data.kitchenSection as never,
        }),
        ...(data.isOnline !== undefined && { isOnline: data.isOnline }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isOnline: true,
        isSuspended: true,
        kitchenSection: true,
      },
    });
  }

  async suspend(id: number) {
    return this.prisma.db.user.update({
      where: { id },
      data: { isSuspended: true, isOnline: false },
      select: { id: true, name: true, isSuspended: true },
    });
  }

  async restore(id: number) {
    return this.prisma.db.user.update({
      where: { id },
      data: { isSuspended: false },
      select: { id: true, name: true, isSuspended: true },
    });
  }

  async softDelete(id: number) {
    return this.prisma.db.user.update({
      where: { id },
      data: { isDeleted: true, isOnline: false },
      select: { id: true, email: true, isDeleted: true },
    });
  }

  async findAllChefsWithName() {
    return this.prisma.db.user.findMany({
      where: { role: 'CHEF', isDeleted: false },
      select: { id: true, name: true },
    });
  }

  async findCompletedItemsToday(chefId: number, startOfDay: Date) {
    return this.prisma.db.orderItem.findMany({
      where: {
        assignedChefId: chefId,
        status: { in: ['READY', 'SERVED'] },
        readyAt: { not: null, gte: startOfDay },
      },
      select: {
        readyAt: true,
        Order: { select: { createdAt: true } },
      },
    });
  }
}
