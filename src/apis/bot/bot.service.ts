import { Injectable } from '@nestjs/common';
import { ActionService } from '../modules/action/action.service';

@Injectable()
export class BotService {
  constructor(private actionService: ActionService) { }

  async showActions(ctx, page = 1) {
    const actions = await this.actionService.findAll(page, 10);

    if (!actions.length) {
      return ctx.reply("Aksiya yo‘q ❌");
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

    return ctx.reply("📦 Aksiyalar:", {
      reply_markup: {
        inline_keyboard: keyboard,
      },
    });
  }
}