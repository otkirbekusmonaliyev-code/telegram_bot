import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { session } from 'telegraf';
import { ConfigModule } from '@nestjs/config';

import { BotUpdate } from './apis/bot/bot.update';
import { BotService } from './apis/bot/bot.service';
import { UserService } from './apis/modules/user/user.service';
import { ActionService } from './apis/modules/action/action.service';
import { LogService } from './apis/modules/log/log.service';
import { PrismaService } from './apis/prisma/prisma.service';
import { roleMiddleware } from './apis/middleware/role.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TelegrafModule.forRootAsync({
      imports: [],
      useFactory: async (userService: UserService) => ({
        token: process.env.BOT_TOKEN!,
        middlewares: [
          session(),
          roleMiddleware(userService)
        ],
      }),
      inject: [UserService],
    }),
  ],
  providers: [
    BotUpdate,
    BotService,
    UserService,
    ActionService,
    PrismaService,
    LogService,
  ],
})
export class AppModule {}
