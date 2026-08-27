import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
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
    private readonly config: ConfigService,
  ) {
    cloudinary.config({
      cloud_name:
        this.config.get<string>('CLOUDINARY_CLOUD_NAME') || 'dr1sdqxoj',
      api_key:
        this.config.get<string>('CLOUDINARY_API_KEY') || '811892547825598',
      api_secret:
        this.config.get<string>('CLOUDINARY_API_SECRET') ||
        'jp6aTGr6gv5acwQ5N3Bo0bYTnFU',
    });
  }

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

  async uploadProfilePicture(userId: number, file: Express.Multer.File) {
    try {
      const cloudName =
        this.config.get<string>('CLOUDINARY_CLOUD_NAME') || 'dr1sdqxoj';
      const apiKey =
        this.config.get<string>('CLOUDINARY_API_KEY') || '811892547825598';
      const apiSecret =
        this.config.get<string>('CLOUDINARY_API_SECRET') ||
        'jp6aTGr6gv5acwQ5N3Bo0bYTnFU';

      const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'dineai/profiles',
            cloud_name: cloudName,
            api_key: apiKey,
            api_secret: apiSecret,
            resource_type: 'image',
            transformation: [{ width: 600, crop: 'limit', quality: 'auto:good' }],
          },
          (error, res) => {
            if (error) reject(error);
            else if (res) resolve(res);
            else reject(new Error('Cloudinary returned empty response'));
          },
        );
        stream.end(file.buffer);
      });

      const updated = await this.profileRepo.updateProfile(userId, {
        profilePic: result.secure_url,
      });

      await this.audit.log(
        userId,
        'PROFILE_PICTURE_UPDATED',
        `User #${userId} updated their profile picture`,
      );

      return updated;
    } catch (err: unknown) {
      const e = err as { message?: string; error?: { message?: string } };
      const message =
        e?.message ||
        e?.error?.message ||
        (typeof err === 'object' ? JSON.stringify(err) : String(err));
      throw new InternalServerErrorException(
        `Profile picture upload failed: ${message}`,
      );
    }
  }

  async getActivityLogs(userId: number, limit = 20) {
    return this.profileRepo.getActivityLogs(userId, limit);
  }
}
