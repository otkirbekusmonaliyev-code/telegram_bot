import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class LogService {
  constructor(private prisma: PrismaService) { }

  async create(data: { userId: number; action: string; targetId?: number; details?: any }) {
    return this.prisma.log.create({ 
      data: {
        ...data,
        targetId: data.targetId ? BigInt(data.targetId) : null,
        details: data.details ? JSON.stringify(data.details) : undefined,
      }
    });
  }

  async findRecent(limit: number = 10) {
    return this.prisma.log.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { user: true }
    });
  }

  async findByUser(userId: number, limit: number = 20) {
    return this.prisma.log.findMany({
      where: { userId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { user: true }
    });
  }

  async getStats() {
    return this.prisma.log.groupBy({
      by: ['action'],
      _count: { _all: true },
      orderBy: { _count: { _all: 'desc' } }
    });
  }
}

