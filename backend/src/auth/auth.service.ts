import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthRepository } from './auth.repository';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly jwtService: JwtService,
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
}
