import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

@Injectable()
export class MenuRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPublic() {
    return this.prisma.db.menuItem.findMany({
      where: { isDeleted: false },
      orderBy: [{ category: 'asc' }, { id: 'asc' }],
    });
  }

  async findAll() {
    return this.prisma.db.menuItem.findMany({
      where: { isDeleted: false },
      orderBy: { id: 'desc' },
    });
  }

  async findById(id: number) {
    return this.prisma.db.menuItem.findUnique({
      where: { id },
      select: { id: true, isDeleted: true },
    });
  }

  async findByIdWithDetails(id: number) {
    return this.prisma.db.menuItem.findUnique({ where: { id } });
  }

  async create(dto: CreateMenuItemDto) {
    return this.prisma.db.menuItem.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        category: dto.category,
        estimatedPrepTime: dto.estimatedPrepTime,
        imageUrl: dto.imageUrl,
        aiTags: dto.aiTags ?? [],
        timeSlots: dto.timeSlots ?? [],
        weatherTags: dto.weatherTags ?? [],
        isAvailable: dto.isAvailable ?? true,
      },
    });
  }

  async update(id: number, dto: UpdateMenuItemDto) {
    return this.prisma.db.menuItem.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.estimatedPrepTime !== undefined && {
          estimatedPrepTime: dto.estimatedPrepTime,
        }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.aiTags !== undefined && { aiTags: dto.aiTags }),
        ...(dto.timeSlots !== undefined && { timeSlots: dto.timeSlots }),
        ...(dto.weatherTags !== undefined && { weatherTags: dto.weatherTags }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
      },
    });
  }

  async softDelete(id: number) {
    return this.prisma.db.menuItem.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  async updateAvailability(id: number, isAvailable: boolean) {
    return this.prisma.db.menuItem.update({
      where: { id },
      data: { isAvailable },
    });
  }
}
