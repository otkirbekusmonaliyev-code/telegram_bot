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

  async findAll(page: number, limit: number) {
    const safePage = Number(page) || 1;
    const safeLimit = Number(limit) || 10;

    return this.prisma.action.findMany({
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      orderBy: { createdAt: 'desc' },
    });
  }
}