import { Injectable } from '@nestjs/common';
import { Context } from 'telegraf';
import { ActionService } from '../modules/action/action.service';
import { LogService } from '../modules/log/log.service';

@Injectable()
export class BotService {
  constructor(
    private readonly actionService: ActionService,
    private readonly logService: LogService
  ) {}

  async showActions(ctx: Context, page = 1, query?: string) {
    const actions = await this.actionService.findAll(page, 10, query);

    if (!actions.length) {
      return ctx.reply(query ? `❌ "${query}" bo'yicha topilmadi` : "Aksiya yo‘q ❌");
    }

    const keyboard = actions.map((item) => {
      const title =
        typeof item.title === 'string'
          ? item.title
          : JSON.stringify(item.title);

      return [
        {
          text: `🧸 ${title}`,
          callback_data: `action_${item.id}`,
        },
      ];
    });

    keyboard.push([
      { text: "⬅️", callback_data: `page_${page - 1}` },
      { text: "➡️", callback_data: `page_${page + 1}` },
    ]);

    const title = query ? `🔍 "${query}" natijalari:` : "📦 Aksiyalar:";
    return ctx.reply(title, {
      reply_markup: {
        inline_keyboard: keyboard,
      },
    });
  }

  async getStats(ctx: Context) {
    const actionStats = await this.actionService.getStats();
    const logStats = await this.logService.getStats();

    let text = `📊 STATISTIKA\n\n`;
    text += `Aksiyalar: ${actionStats.total} ta\n`;
    text += `Oxirgi 7 kun: ${actionStats.daily.reduce((sum, d) => sum + (d._count?.id || 0), 0)} ta\n\n`;

    text += 'Log harakatlari:\n';
    logStats.forEach(stat => {
      text += `• ${stat.action}: ${stat._count?._all || 0} marta\n`;
    });

    await ctx.reply(text);
  }

  async broadcast(ctx: Context, message: string) {
    const users = await this.logService.prisma.user.findMany({ select: { telegramId: true } });
    let sent = 0;
    for (const user of users) {
      try {
        await ctx.telegram.sendMessage(Number(user.telegramId), message);
        sent++;
      } catch (e) {
        // skip invalid
      }
    }
    return ctx.reply(`📢 ${sent}/${users.length} ga yuborildi`);
  }

  async logAction(ctx: Context, action: string, targetId?: number, details?: any) {
    const user = (ctx.session as any)?.user;
    if (user) {
      await this.logService.create({
        userId: user.id,
        action,
        targetId,
        details,
      });
    }
  }
}
