import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findProfile(userId: number) {
    return this.prisma.db.user.findUnique({
      where: { id: userId, isDeleted: false },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        profilePic: true,
        kitchenSection: true,
        isOnline: true,
        createdAt: true,
      },
    });
  }

  async findPasswordHash(userId: number) {
    return this.prisma.db.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
  }

  async updateProfile(
    userId: number,
    data: { name?: string; phone?: string; profilePic?: string },
  ) {
    return this.prisma.db.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        profilePic: true,
        kitchenSection: true,
        isOnline: true,
        createdAt: true,
      },
    });
  }

  async updatePassword(userId: number, passwordHash: string) {
    return this.prisma.db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  async getActivityLogs(userId: number, limit: number) {
    return this.prisma.db.activityLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
      select: { id: true, action: true, details: true, createdAt: true },
    });
  }
}
