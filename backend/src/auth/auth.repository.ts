import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.db.user.findUnique({ where: { email } });
  }

  async findById(userId: number) {
    return this.prisma.db.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        kitchenSection: true,
        profilePic: true,
        createdAt: true,
        isOnline: true,
        isSuspended: true,
        currentQueueTime: true,
      },
    });
  }

  async invalidateUserResetTokens(userId: number) {
    return this.prisma.db.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });
  }

  async createPasswordResetToken(
    userId: number,
    tokenHash: string,
    expiresAt: Date,
  ) {
    return this.prisma.db.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  async findValidResetToken(tokenHash: string) {
    return this.prisma.db.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    });
  }

  async markResetTokenUsed(id: number) {
    return this.prisma.db.passwordResetToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async updatePassword(userId: number, passwordHash: string) {
    return this.prisma.db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }
}
