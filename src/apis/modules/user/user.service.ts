import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) { }

  // ================= FIND OR CREATE =================
  async findOrCreate(telegramId: number) {
    let user = await this.prisma.user.findUnique({
      where: { telegramId },
    });

    if (!user) {
      let role: Role = Role.USER;

      if (telegramId == Number(process.env.SUPER_ADMIN_ID)) {
        role = Role.SUPER_ADMIN;
      }

      user = await this.prisma.user.create({
        data: { telegramId, role },
      });
    }

    return user;
  }

  // ================= ADMIN SET =================
  async setAdmin(telegramId: number) {
    if (!telegramId || telegramId <= 0) {
      throw new Error('INVALID_TELEGRAM_ID');
    }
    return this.prisma.user.upsert({
      where: { telegramId: BigInt(telegramId) },
      update: { role: Role.ADMIN },
      create: { telegramId: BigInt(telegramId), role: Role.ADMIN },
    });
  }

  // ================= ADMIN REMOVE =================
  async removeAdmin(telegramId: number) {
    if (!telegramId || telegramId <= 0) {
      throw new Error('INVALID_TELEGRAM_ID');
    }
    const user = await this.prisma.user.findUnique({
      where: { telegramId: BigInt(telegramId) },
    });

    if (!user) {
      throw new Error('NOT_FOUND');
    }

    return this.prisma.user.update({
      where: { telegramId: BigInt(telegramId) },
      data: { role: Role.USER },
    });
  }

  // ================= FIND BY TELEGRAM ID =================
  async findByTelegramId(telegramId: number) {
    if (!telegramId || telegramId <= 0) {
      throw new Error('INVALID_TELEGRAM_ID');
    }
    return this.prisma.user.findUnique({
      where: { telegramId: BigInt(telegramId) },
    });
  }

  // ================= UPDATE ROLE =================
  async updateRole(telegramId: number, role: Role) {
    if (!telegramId || telegramId <= 0) {
      throw new Error('INVALID_TELEGRAM_ID');
    }
    if (!Object.values(Role).includes(role)) {
      throw new Error('INVALID_ROLE');
    }
    return this.prisma.user.update({
      where: { telegramId: BigInt(telegramId) },
      data: { role },
    });
  }
}
