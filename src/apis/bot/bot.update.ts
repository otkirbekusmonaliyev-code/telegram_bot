import {
  Update,
  Start,
  On,
  Command,
  Ctx,
  Action,
} from 'nestjs-telegraf';

import { UserService } from '../modules/user/user.service';
import { BotService } from './bot.service';
import { ActionService } from '../modules/action/action.service';
import { LogService } from '../modules/log/log.service';
import { mainMenu, getMenuByRole } from '../keyboards/main.keyboard';

@Update()
export class BotUpdate {
  constructor(
    private userService: UserService,
    private botService: BotService,
    private actionService: ActionService,
    private logService: LogService,
  ) { }

  private hasRole(ctx: any, requiredRoles: string[]): boolean {
    const userRole = (ctx.session as any)?.user?.role || 'USER';
    return requiredRoles.includes(userRole);
  }

  // ================= START =================
  @Start()
  async start(@Ctx() ctx: any) {
    const user = await this.userService.findOrCreate(ctx.from.id);

    ctx.session = {
      user,
      step: null,
    };

    return ctx.reply(
      "🧸 LeyLek Kids botiga xush kelibsiz!",
      getMenuByRole(ctx),
    );
  }

  // ================= TEXT HANDLER =================
  @On('text')
  async onText(@Ctx() ctx: any) {
    const text = ctx.message?.text?.trim();

    if (!text) return;

    // session init safety
    ctx.session = ctx.session || { user: {}, step: null };

    // 1️⃣ PRIORITY: STEP FLOW
    if (ctx.session.step) {
      return this.handleSteps(ctx);
    }

    // 2️⃣ DYNAMIC COMMAND ROUTER (role-based)
    const baseCommands: Record<string, (ctx: any) => Promise<any>> = {
      '/command': this.showCommands.bind(this),
    };

    const adminCommands: Record<string, (ctx: any) => Promise<any>> = {
      '/add_action': this.startAddAction.bind(this),
      '/delete_action': this.startDeleteAction.bind(this),
    };

    const superAdminCommands: Record<string, (ctx: any) => Promise<any>> = {
      '/add_admin': this.startAddAdmin.bind(this),
      '/delete_admin': this.startDeleteAdmin.bind(this),
      '/update_role': this.startUpdateRole.bind(this),
      '/stats': () => this.botService.getStats(ctx),
      '/broadcast': this.startBroadcast.bind(this),
    };

    let availableCommands = { ...baseCommands };

    if (this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN'])) {
      availableCommands = { ...availableCommands, ...adminCommands };
    }

    if (this.hasRole(ctx, ['SUPER_ADMIN'])) {
      availableCommands = { ...availableCommands, ...superAdminCommands };
    }

    if (availableCommands[text]) {
      return availableCommands[text](ctx);
    }

    // 3️⃣ MENU ROUTER
    const menuMap: Record<string, () => Promise<any>> = {
      '1': () => ctx.reply("https://t.me/leylek_kids"),
      '2': () => ctx.reply("https://t.me/leylek_kids"),
      '3': () => this.botService.showActions(ctx, 1),
      '5': () => this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN']) ? this.botService.getStats(ctx) : ctx.reply('❌ Ruxsat yo\'q'),
      '6': () => this.hasRole(ctx, ['SUPER_ADMIN']) ? ctx.reply('👑 Super Admin menyusi:\n/add_admin\n/delete_admin\n/update_role\n/broadcast') : ctx.reply('❌ Ruxsat yo\'q'),
      '4': () =>
        ctx.reply(
          `🧸 Leylek Kids haqida

Leylek Kids — bu bolalar uchun zamonaviy, sifatli va qulay kiyimlar, poyabzallar hamda chaqaloqlar uchun zarur mahsulotlarni taklif qiluvchi do‘konlar tarmog‘i. Do‘konlar Toshkent bo‘ylab bir nechta filiallarga ega bo‘lib, ota-onalar uchun bolalar kiyimlarini bir joydan qulay xarid qilish imkonini beradi.

👕 Nimalar sotiladi?
Yangi tug‘ilgan chaqaloqlar kiyimlari
O‘g‘il va qiz bolalar uchun kundalik kiyimlar
Maktab formasi va sport kiyimlar
Bolalar poyabzallar
Aksessuarlar va mavsumiy kiyimlar
⭐ Afzalliklari
Sifatli va yumshoq materiallar
Bolalar uchun qulay dizaynlar
Har xil yosh uchun keng assortiment
Toshkent bo‘ylab bir nechta filiallar
Kundalik va zamonaviy uslubdagi kiyimlar
🕒 Ish vaqti

Ko‘p filiallar odatda 08:00 – 22:00 / 23:00 gacha ishlaydi.`,
        ),
    };

    const menuKey = text.match(/\\d/)?.[0];

    if (menuKey && menuMap[menuKey]) {
      return menuMap[menuKey]();
    }

    // 4️⃣ fallback
    return ctx.reply("❓ Noma'lum buyruq. Menyudan tanlang.", getMenuByRole(ctx));
  }

  // ================= ADMIN STARTERS =================
  async startAddAction(ctx: any) {
    if (!this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN'])) {
      return ctx.reply("❌ Ruxsat yo'q");
    }

    ctx.session.step = 'title';
    return ctx.reply("📌 Product nomini yoz:");
  }

  async startDeleteAction(ctx: any) {
    if (!this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN'])) {
      return ctx.reply("❌ Ruxsat yo'q");
    }

    ctx.session.step = 'delete';
    return ctx.reply("🗑 Product ID yubor:");
  }

  async startAddAdmin(ctx: any) {
    if (!this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN'])) {
      return ctx.reply("❌ Faqat SUPER_ADMIN / ADMIN");
    }

    ctx.session.step = 'add_admin';
    return ctx.reply("👤 Telegram ID yubor:");
  }

  async startDeleteAdmin(ctx: any) {
    if (!this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN'])) {
      return ctx.reply("❌ Faqat SUPER_ADMIN / ADMIN o'chira oladi");
    }

    ctx.session.step = 'delete_admin';
    return ctx.reply("👤 O'chiriladigan admin ID yubor:");
  }

  async startUpdateRole(ctx: any) {
    if (!this.hasRole(ctx, ['SUPER_ADMIN'])) {
      return ctx.reply("❌ Faqat SUPER_ADMIN");
    }

    ctx.session.step = 'update_role_chatId';
    return ctx.reply("👤 Role o'zgartiriladigan user chatId sini yubor:");
  }

  async showCommands(ctx: any) {
    if (!this.hasRole(ctx, ['ADMIN', 'SUPER_ADMIN'])) {
      return ctx.reply("❌ Ruxsat yo'q");
    }

    let commandsText = `📌 ADMIN COMMANDLAR

🔹 /add_action ➜ Yangi aksiya qo'shish
🔹 /delete_action ➜ Aksiya o'chirish
🔹 /command ➜ Ro'yxat ko'rish`;

    if (this.hasRole(ctx, ['SUPER_ADMIN'])) {
      commandsText += `

🔹 /add_admin ➜ Admin qo'shish
🔹 /delete_admin ➜ Admin o'chirish
🔹 /update_role ➜ Role o'zgartirish`;
    }

    return ctx.reply(commandsText);
  }

  // ================= STEP SYSTEM (unchanged - role checked before entry) =================
  async handleSteps(ctx: any) {
    const step = ctx.session.step;

    if (step === 'title') {
      ctx.session.title = ctx.message.text;
      ctx.session.step = 'description';

      if (ctx.session.lastBotMessageId) {
        await ctx.telegram.deleteMessage(
          ctx.chat.id,
          ctx.session.lastBotMessageId
        ).catch(() => {});
      }

      const msg = await ctx.reply("📝 Description yoz:");
      ctx.session.lastBotMessageId = msg.message_id;
      return msg;
    }

    if (step === 'description') {
      ctx.session.description = ctx.message.text;
      ctx.session.step = 'image';
      return ctx.reply("🖼 Rasm yubor:");
    }

    if (step === 'delete') {
      const id = Number(ctx.message.text);
      if (isNaN(id)) {
        return ctx.reply("❌ Faqat raqam yubor (ID)");
      }

      try {
        await this.actionService.delete(id);
        ctx.reply("✅ O'chirildi");
      } catch {
        ctx.reply("❌ Topilmadi");
      }

      ctx.session = { step: null };
      return;
    }

    if (step === 'add_admin') {
      const telegramId = Number(ctx.message.text);
      if (isNaN(telegramId)) {
        return ctx.reply("❌ Faqat raqam yubor (Telegram ID)");
      }

      await this.userService.setAdmin(telegramId);
      ctx.reply("✅ Admin qo'shildi");
      ctx.session = { step: null };
      return;
    }

    if (step === 'delete_admin') {
      const telegramId = Number(ctx.message.text);
      if (isNaN(telegramId)) {
        return ctx.reply("❌ Faqat raqam yubor (Telegram ID)");
      }

      try {
        await this.userService.removeAdmin(telegramId);
        ctx.reply("✅ Admin olib tashlandi");
      } catch {
        ctx.reply("❌ Bunday foydalanuvchi yo'q");
      }

      ctx.session = { step: null };
      return;
    }

    if (step === 'update_role_chatId') {
      const chatId = Number(ctx.message.text);
      const targetUser = await this.userService.findByTelegramId(chatId);

      if (!targetUser) {
        ctx.session = { step: null };
        return ctx.reply("❌ User topilmadi");
      }

      ctx.session.targetChatId = chatId;
      ctx.session.step = 'update_role_select';

      return ctx.reply("🔧 Role tanlang:", {
        reply_markup: {
          inline_keyboard: [
            [
              { text: "USER", callback_data: "role_USER" },
              { text: "ADMIN", callback_data: "role_ADMIN" },
            ],
            [
              { text: "SUPER_ADMIN", callback_data: "role_SUPER_ADMIN" },
            ],
          ],
        }
      });
    }
  }

  @On('photo')
  async onPhoto(@Ctx() ctx: any) {
    if (!ctx.session || ctx.session.step !== 'image') return;

    const fileId = ctx.message.photo?.at(-1)?.file_id;
    if (!fileId) return;

    await this.actionService.create({
      title: ctx.session.title,
      description: ctx.session.description,
      image: fileId,
    });

    ctx.session = { step: null };
    return ctx.reply("✅ Aksiya qo'shildi", getMenuByRole(ctx));
  }

  // Pagination & Actions (unchanged)
  @Action(/next_(\\d+)/)
  async next(ctx: any) {
    const page = Number(ctx.match[1]) + 1;
    return this.botService.showActions(ctx, page);
  }

  @Action(/prev_(\\d+)/)
  async prev(ctx: any) {
    const page = Math.max(1, Number(ctx.match[1]) - 1);
    return this.botService.showActions(ctx, page);
  }

  @Action(/action_(\\d+)/)
  async showAction(@Ctx() ctx: any) {
    const id = Number(ctx.match[1]);
    const action = await this.actionService.findOne(id);

    if (!action) {
      return ctx.reply("Topilmadi ❌");
    }

    return ctx.replyWithPhoto(action.image, {
      caption: `
🧸 PRODUCT DETAIL

🆔 ID: ${action.id}
📌 Nomi: ${String(action.title)}

📝 Tavsif:
${typeof action.description === 'string'
          ? action.description
          : JSON.stringify(action.description)
        }
`,
    });
  }

  @Action(/role_(USER|ADMIN|SUPER_ADMIN)/)
  async onRoleSelect(@Ctx() ctx: any) {
    const actor = await this.userService.findOrCreate(ctx.from.id);

    if (!this.hasRole(ctx, ['SUPER_ADMIN'])) {
      return ctx.answerCbQuery("❌ Ruxsat yo'q");
    }

    const role = ctx.match[1];
    const chatId = ctx.session?.targetChatId;

    if (!chatId) {
      return ctx.answerCbQuery("❌ User tanlanmagan");
    }

    await this.userService.updateRole(chatId, role);
    ctx.session = { step: null };

    return ctx.answerCbQuery("✅ Role o'zgardi");
  }

  @Action(/page_(\\d+)/)
  async changePage(@Ctx() ctx: any) {
    const page = Number(ctx.match[1]);
    if (page < 1) {
      return ctx.answerCbQuery("Bu birinchi sahifa");
    }
    return this.botService.showActions(ctx, page);
  }
}

