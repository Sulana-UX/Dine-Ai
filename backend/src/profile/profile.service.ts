import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { ProfileRepository } from './profile.repository';
import { AuditLogService } from '../audit-log/audit-log.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@Injectable()
export class ProfileService {
  constructor(
    private readonly profileRepo: ProfileRepository,
    private readonly audit: AuditLogService,
  ) {}

  async getProfile(userId: number) {
    const user = await this.profileRepo.findProfile(userId);
    if (!user) throw new NotFoundException('User profile not found.');
    return user;
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const updated = await this.profileRepo.updateProfile(userId, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.profilePic !== undefined && { profilePic: dto.profilePic }),
    });
    await this.audit.log(
      userId,
      'PROFILE_UPDATED',
      `User #${userId} updated their profile`,
    );
    return updated;
  }

  // Mirrors ChangePasswordDto @Matches rules + frontend STRONG_PW_RE — all three must stay in sync.
  private static readonly STRONG_PW_RE =
    /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

  async changePassword(userId: number, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New passwords do not match.');
    }
    if (dto.newPassword === dto.oldPassword) {
      throw new BadRequestException(
        'New password must differ from the current password.',
      );
    }
    if (!ProfileService.STRONG_PW_RE.test(dto.newPassword)) {
      throw new BadRequestException(
        'New password must be at least 8 characters and contain an uppercase letter, ' +
          'a lowercase letter, a number, and a special character (!@#$%^&*).',
      );
    }

    const user = await this.profileRepo.findPasswordHash(userId);
    if (!user) throw new NotFoundException('User not found.');

    const valid = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!valid)
      throw new UnauthorizedException('Current password is incorrect.');

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.profileRepo.updatePassword(userId, passwordHash);
    await this.audit.log(
      userId,
      'PASSWORD_CHANGED',
      `User #${userId} changed their password`,
    );

    return { success: true };
  }

  async updateProfilePicture(userId: number, url: string) {
    const updated = await this.profileRepo.updateProfile(userId, {
      profilePic: url,
    });
    await this.audit.log(
      userId,
      'PROFILE_PICTURE_UPDATED',
      `User #${userId} updated their profile picture`,
    );
    return updated;
  }

  async getActivityLogs(userId: number, limit = 20) {
    return this.profileRepo.getActivityLogs(userId, limit);
  }
}
