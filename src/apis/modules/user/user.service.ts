import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '@prisma/client'; 

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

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

  async setAdmin(telegramId: number) {
    return this.prisma.user.upsert({
      where: { telegramId },
      update: { role: Role.ADMIN },
      create: { telegramId, role: Role.ADMIN },
    });
  }
}