import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { AuthRepository } from './auth.repository';
import { AuditLogService } from '../audit-log/audit-log.service';
import { MailService } from '../mail/mail.service';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly audit: AuditLogService,
  ) {}

  async getMe(userId: number) {
    return this.authRepo.findById(userId);
  }

  async login(dto: LoginDto) {
    const user = await this.authRepo.findByEmail(dto.email.toLowerCase());

    if (!user || user.isDeleted) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (
      user.role !== 'MANAGER' &&
      user.role !== 'CHEF' &&
      user.role !== 'WAITER'
    ) {
      throw new UnauthorizedException('Access denied for this role.');
    }

    if (user.isSuspended) {
      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been temporarily suspended.',
      });
    }

    const payload = { sub: user.id, role: user.role };
    const token = this.jwtService.sign(payload);

    return { token, role: user.role, name: user.name };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const genericResponse = {
      message:
        'If an account exists for that email, a password reset link has been sent.',
    };

    const user = await this.authRepo.findByEmail(dto.email.toLowerCase());
    if (!user || user.isDeleted || user.isSuspended) {
      return genericResponse;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await this.authRepo.invalidateUserResetTokens(user.id);
    await this.authRepo.createPasswordResetToken(user.id, tokenHash, expiresAt);

    const frontendUrl =
      process.env.FRONTEND_URL?.split(',')[0]?.trim() ??
      'http://localhost:3000';
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;
    await this.mailService.sendPasswordReset(user.email, user.name, resetUrl);

    await this.audit.log(
      user.id,
      'PASSWORD_RESET_REQUESTED',
      `Password reset requested for ${user.email}`,
    );

    return genericResponse;
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New passwords do not match.');
    }

    const tokenHash = crypto.createHash('sha256').update(dto.token).digest('hex');
    const resetToken = await this.authRepo.findValidResetToken(tokenHash);
    if (!resetToken) {
      throw new BadRequestException('This reset link is invalid or has expired.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.authRepo.updatePassword(resetToken.userId, passwordHash);
    await this.authRepo.markResetTokenUsed(resetToken.id);

    await this.audit.log(
      resetToken.userId,
      'PASSWORD_RESET_COMPLETED',
      `Password reset completed for user #${resetToken.userId}`,
    );

    return { success: true };
  }
}
