// src/modules/action/action.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ActionService {
  constructor(private prisma: PrismaService) { }

  async create(data) {
    return this.prisma.action.create({ data });
  }

  async findOne(id: number) {
    return this.prisma.action.findUnique({
      where: { id },
    });
  }

  async delete(id: number) {
    return this.prisma.action.delete({
      where: { id },
    });
  }

  async findAll(page: number, limit: number, query?: string) {
    const safePage = Number(page) || 1;
    const safeLimit = Number(limit) || 10;

    const where = query ? {
      title: {
        contains: query,
        mode: 'insensitive' as const
      }
    } : {};

    return this.prisma.action.findMany({
      where,
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      orderBy: { createdAt: 'desc' },
    });
  }

  async search(query: string, page = 1, limit = 10) {
    return this.findAll(page, limit, query);
  }

  async getStats() {
    const [total, count] = await Promise.all([
      this.prisma.action.count(),
      this.prisma.action.groupBy({
        by: ['createdAt'],
        _count: { id: true },
        orderBy: { createdAt: 'desc' }
      })
    ]);
    return { total, daily: count.slice(0, 7) };
  }
}
