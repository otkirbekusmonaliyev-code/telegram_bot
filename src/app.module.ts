import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { session } from 'telegraf';
import { ConfigModule } from '@nestjs/config';

import { BotUpdate } from './apis/bot/bot.update';
import { BotService } from './apis/bot/bot.service';
import { UserService } from './apis/modules/user/user.service';
import { ActionService } from './apis/modules/action/action.service';
import { PrismaService } from './apis/prisma/prisma.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TelegrafModule.forRoot({
      token: process.env.BOT_TOKEN!,
      middlewares: [session()],
    }),
  ],
  providers: [
    BotUpdate,
    BotService,
    UserService,
    ActionService,
    PrismaService,
  ],
})
export class AppModule {}