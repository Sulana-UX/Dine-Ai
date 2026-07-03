import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { GenerateTagsDto } from './dto/generate-tags.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { MenuService } from './menu.service';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  // ── Static sub-routes first (must come before /:id routes) ─────────────────

  // GET /api/v1/menu/public — no auth, customer-facing
  @Get('public')
  findPublic() {
    return this.menuService.findPublic();
  }

  // POST /api/v1/menu/ai-tags
  @UseGuards(JwtGuard)
  @Post('ai-tags')
  generateAiTags(@Body() dto: GenerateTagsDto) {
    return this.menuService.generateAiTags(dto);
  }

  // POST /api/v1/menu/upload
  @UseGuards(JwtGuard)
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
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file provided.');
    return this.menuService.uploadImage(file);
  }

  // ── Collection routes ───────────────────────────────────────────────────────

  // GET /api/v1/menu
  @UseGuards(JwtGuard)
  @Get()
  findAll() {
    return this.menuService.findAll();
  }

  // POST /api/v1/menu
  @UseGuards(JwtGuard)
  @Post()
  create(@Body() dto: CreateMenuItemDto) {
    return this.menuService.create(dto);
  }

  // ── Item routes ─────────────────────────────────────────────────────────────

  // PATCH /api/v1/menu/:id
  @UseGuards(JwtGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.menuService.update(id, dto);
  }

  // DELETE /api/v1/menu/:id
  @UseGuards(JwtGuard)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.menuService.remove(id);
  }

  // PATCH /api/v1/menu/:id/availability
  @UseGuards(JwtGuard)
  @Patch(':id/availability')
  updateAvailability(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.menuService.updateAvailability(id, dto);
  }

  // POST /api/v1/menu/:id/refine
  @UseGuards(JwtGuard)
  @Post(':id/refine')
  refineItemTags(@Param('id', ParseIntPipe) id: number) {
    return this.menuService.refineItemTags(id);
  }
}
