import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Request } from 'express';
import { JwtGuard, JwtPayload } from '../auth/guards/jwt.guard';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfilePictureDto } from './dto/update-profile-picture.dto';

type AuthRequest = Request & { user: JwtPayload };

@UseGuards(JwtGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  getProfile(@Req() req: Request) {
    return this.profileService.getProfile((req as AuthRequest).user.sub);
  }

  // Must be declared before any :id routes (none here, but good practice)
  @Get('activity')
  getActivityLogs(@Req() req: Request, @Query('limit') limit?: string) {
    const parsedLimit = limit ? parseInt(limit, 10) : undefined;
    return this.profileService.getActivityLogs(
      (req as AuthRequest).user.sub,
      parsedLimit,
    );
  }

  @Patch()
  updateProfile(@Req() req: Request, @Body() dto: UpdateProfileDto) {
    return this.profileService.updateProfile(
      (req as AuthRequest).user.sub,
      dto,
    );
  }

  @Patch('password')
  changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) {
    return this.profileService.changePassword(
      (req as AuthRequest).user.sub,
      dto,
    );
  }

  @Patch('picture')
  updateProfilePicture(
    @Req() req: Request,
    @Body() dto: UpdateProfilePictureDto,
  ) {
    return this.profileService.updateProfilePicture(
      (req as AuthRequest).user.sub,
      dto.url,
    );
  }

  @Post('picture/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
      fileFilter: (_, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only image files are accepted.'), false);
        }
      },
    }),
  )
  uploadProfilePicture(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file provided.');
    return this.profileService.uploadProfilePicture(
      (req as AuthRequest).user.sub,
      file,
    );
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
      fileFilter: (_, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only image files are accepted.'), false);
        }
      },
    }),
  )
  uploadProfilePictureAlias(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file provided.');
    return this.profileService.uploadProfilePicture(
      (req as AuthRequest).user.sub,
      file,
    );
  }
}
