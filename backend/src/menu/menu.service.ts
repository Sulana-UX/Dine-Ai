import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { MenuRepository } from './menu.repository';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { GenerateTagsDto } from './dto/generate-tags.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { MenuGateway } from './menu.gateway';

export interface AiTagsResult {
  aiTags: string[];
  timeSlots: string[];
  weatherTags: string[];
}

function resolveCloudinaryCredentials(config: ConfigService) {
  let cloudName = config.get<string>('CLOUDINARY_CLOUD_NAME')?.trim() || 'dr1sdqxoj';
  let rawKey = config.get<string>('CLOUDINARY_API_KEY')?.trim() || '811892547825598';
  let rawSecret = config.get<string>('CLOUDINARY_API_SECRET')?.trim() || 'jp6aTGr6gv5acwQ5N3Bo0bYTnFU';

  let apiKey = rawKey;
  let apiSecret = rawSecret;

  if (!/^\d+$/.test(apiKey) && /^\d+$/.test(apiSecret)) {
    apiKey = rawSecret;
    apiSecret = rawKey;
  } else if (!/^\d+$/.test(apiKey)) {
    apiKey = '811892547825598';
    if (!apiSecret || /^\d+$/.test(apiSecret)) {
      apiSecret = rawKey.length >= 10 ? rawKey : 'jp6aTGr6gv5acwQ5N3Bo0bYTnFU';
    }
  }

  if (!apiSecret || apiSecret.length < 10) {
    apiSecret = 'jp6aTGr6gv5acwQ5N3Bo0bYTnFU';
  }

  if (!cloudName) {
    cloudName = 'dr1sdqxoj';
  }

  return { cloudName, apiKey, apiSecret };
}

@Injectable()
export class MenuService {
  private readonly aiServiceUrl: string;

  constructor(
    private readonly menuRepo: MenuRepository,
    private readonly config: ConfigService,
    private readonly gateway: MenuGateway,
  ) {
    this.aiServiceUrl = config.get<string>(
      'AI_SERVICE_URL',
      'http://localhost:8000',
    );

    const creds = resolveCloudinaryCredentials(this.config);
    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
    });
  }

  // ── CRUD ───────────────────────────────────────────────────────────────────

  async findPublic() {
    return this.menuRepo.findPublic();
  }

  async findAll() {
    return this.menuRepo.findAll();
  }

  async create(dto: CreateMenuItemDto) {
    try {
      const item = await this.menuRepo.create(dto);
      this.gateway.emit('CREATED', item as Record<string, unknown>);
      return item;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[MenuService.create] Prisma error:', message);
      throw new InternalServerErrorException(
        `Failed to create menu item: ${message}`,
      );
    }
  }

  async update(id: number, dto: UpdateMenuItemDto) {
    await this.assertExists(id);
    const item = await this.menuRepo.update(id, dto);
    this.gateway.emit('UPDATED', item as Record<string, unknown>);
    return item;
  }

  async remove(id: number) {
    await this.assertExists(id);
    const item = await this.menuRepo.softDelete(id);
    this.gateway.emit('DELETED', item as Record<string, unknown>);
    return item;
  }

  async updateAvailability(id: number, dto: UpdateAvailabilityDto) {
    await this.assertExists(id);
    const item = await this.menuRepo.updateAvailability(id, dto.isAvailable);
    this.gateway.emit('AVAILABILITY_CHANGED', item as Record<string, unknown>);
    return item;
  }

  // ── AI tag generation ──────────────────────────────────────────────────────

  async generateAiTags(dto: GenerateTagsDto): Promise<AiTagsResult> {
    try {
      const res = await fetch(`${this.aiServiceUrl}/generate-tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
        signal: AbortSignal.timeout(15_000),
      });

      if (!res.ok) {
        const detail = await res.text();
        throw new Error(`AI service responded ${res.status}: ${detail}`);
      }

      return res.json() as Promise<AiTagsResult>;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new InternalServerErrorException(
        `AI tag generation failed: ${message}`,
      );
    }
  }

  async refineItemTags(id: number): Promise<AiTagsResult> {
    const item = await this.menuRepo.findByIdWithDetails(id);
    if (!item) throw new NotFoundException(`Menu item #${id} not found.`);

    return this.generateAiTags({
      name: item.name,
      description: item.description ?? '',
      category: item.category,
    });
  }

  // ── Cloudinary image upload ────────────────────────────────────────────────

  async uploadImage(file: Express.Multer.File): Promise<{ imageUrl: string }> {
    try {
      const creds = resolveCloudinaryCredentials(this.config);

      const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'dineai/menu',
            cloud_name: creds.cloudName,
            api_key: creds.apiKey,
            api_secret: creds.apiSecret,
            resource_type: 'image',
            transformation: [{ width: 800, crop: 'limit', quality: 'auto:good' }],
          },
          (error, res) => {
            if (error) reject(error);
            else if (res) resolve(res);
            else reject(new Error('Cloudinary returned empty response'));
          },
        );
        stream.end(file.buffer);
      });

      return { imageUrl: result.secure_url };
    } catch (err: unknown) {
      const e = err as { message?: string; error?: { message?: string } };
      const message =
        e?.message ||
        e?.error?.message ||
        (typeof err === 'object' ? JSON.stringify(err) : String(err));
      throw new InternalServerErrorException(`Image upload failed: ${message}`);
    }
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async assertExists(id: number) {
    const item = await this.menuRepo.findById(id);
    if (!item || item.isDeleted) {
      throw new NotFoundException(`Menu item #${id} not found.`);
    }
  }
}
