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
import { mainMenu } from '../keyboards/main.keyboard';

@Update()
export class BotUpdate {
  constructor(
    private userService: UserService,
    private botService: BotService,
    private actionService: ActionService,
  ) { }

  // ================= START =================
  @Start()
  async start(@Ctx() ctx) {
    const user = await this.userService.findOrCreate(ctx.from.id);

    ctx.session = {
      user,
      step: null,
    };

    return ctx.reply(
      "🧸 LeyLek Kids botiga xush kelibsiz!",
      mainMenu,
    );
  }


  // ================= TEXT HANDLER =================
  @On('text')
  async onText(@Ctx() ctx) {
    const text = ctx.message?.text?.trim();

    if (!text) return;

    // session init safety
    ctx.session = ctx.session || {};

    // 1️⃣ PRIORITY: STEP FLOW (wizard system)
    if (ctx.session.step) {
      return this.handleSteps(ctx);
    }

    // 2️⃣ COMMAND ROUTER (clean mapping)
    const commands: Record<string, (ctx: any) => Promise<any>> = {
      '/add_action': this.startAddAction.bind(this),
      '/delete_action': this.startDeleteAction.bind(this),
      '/add_admin': this.startAddAdmin.bind(this),
    };

    if (commands[text]) {
      return commands[text](ctx);
    }

    // 3️⃣ MENU ROUTER (number extraction, emoji-safe)
    const menuMap: Record<string, () => Promise<any>> = {
      '1': () => ctx.reply("https://t.me/leylek_kids"),
      '2': () => ctx.reply("https://t.me/leylek_kids"),
      '3': () => this.botService.showActions(ctx, 1),
      '4': () =>
        ctx.reply(
          `🧸 Leylek Kids haqida

Leylek Kids — bu bolalar uchun zamonaviy, sifatli va qulay kiyimlar, poyabzallar hamda chaqaloqlar uchun zarur mahsulotlarni taklif qiluvchi do‘konlar tarmog‘i. Do‘konlar Toshkent bo‘ylab bir nechta filiallarga ega bo‘lib, ota-onalar uchun bolalar kiyimlarini bir joydan qulay xarid qilish imkonini beradi.

👕 Nimalar sotiladi?
Yangi tug‘ilgan chaqaloqlar kiyimlari
O‘g‘il va qiz bolalar uchun kundalik kiyimlar
Maktab formasi va sport kiyimlari
Bolalar poyabzallari
Aksessuarlar va mavsumiy kiyimlar
⭐ Afzalliklari
Sifatli va yumshoq materiallar
Bolalar uchun qulay dizaynlar
Har xil yosh uchun keng assortiment
Toshkent bo‘ylab bir nechta filiallar
Kundalik va zamonaviy uslubdagi kiyimlar
🕒 Ish vaqti

Ko‘p filiallar odatda 08:00 – 22:00 / 23:00 gacha ishlaydi.`
        ),
    };

    const menuKey = text.match(/\d/)?.[0];

    if (menuKey && menuMap[menuKey]) {
      return menuMap[menuKey]();
    }

    // 4️⃣ fallback
    return ctx.reply("❓ Noma’lum buyruq. Menyudan tanlang.");
  }

  // ================= ADMIN STARTERS =================
  async startAddAction(ctx) {
    const user = await this.userService.findOrCreate(ctx.from.id);

    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return ctx.reply("❌ Ruxsat yo‘q");
    }

    ctx.session.step = 'title';
    return ctx.reply("📌 Product nomini yoz:");
  }

  async startDeleteAction(ctx) {
    const user = await this.userService.findOrCreate(ctx.from.id);

    if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return ctx.reply("❌ Ruxsat yo‘q");
    }

    ctx.session.step = 'delete';
    return ctx.reply("🗑 Product ID yubor:");
  }

  async startAddAdmin(ctx) {
    const user = await this.userService.findOrCreate(ctx.from.id);

    if (user.role !== 'SUPER_ADMIN') {
      return ctx.reply("❌ Faqat SUPER ADMIN");
    }

    ctx.session.step = 'add_admin';
    return ctx.reply("👤 Telegram ID yubor:");
  }

  // ================= STEP SYSTEM =================
  async handleSteps(ctx) {
    const step = ctx.session.step;

    // CREATE ACTION FLOW
    if (step === 'title') {
      ctx.session.title = ctx.message.text;
      ctx.session.step = 'description';
      return ctx.reply("📝 Description yoz:");
    }

    if (step === 'description') {
      ctx.session.description = ctx.message.text;
      ctx.session.step = 'image';
      return ctx.reply("🖼 Rasm yubor:");
    }

    // DELETE
    if (step === 'delete') {
      const id = Number(ctx.message.text);

      try {
        await this.actionService.delete(id);
        ctx.reply("✅ O‘chirildi");
      } catch {
        ctx.reply("❌ Topilmadi");
      }

      ctx.session = {};
      return;
    }

    // ADD ADMIN
    if (step === 'add_admin') {
      const telegramId = Number(ctx.message.text);

      await this.userService.setAdmin(telegramId);

      ctx.reply("✅ Admin qo‘shildi");
      ctx.session = {};
      return;
    }
  }

  // ================= PHOTO =================
  @On('photo')
  async onPhoto(@Ctx() ctx) {
    if (!ctx.session || ctx.session.step !== 'image') return;

    const fileId = ctx.message.photo?.at(-1)?.file_id;
    if (!fileId) return;

    await this.actionService.create({
      title: ctx.session.title,
      description: ctx.session.description,
      image: fileId,
    });

    ctx.session = {};
    return ctx.reply("✅ Aksiya qo‘shildi");
  }

  // ================= PAGINATION =================
  @Action(/next_(\d+)/)
  async next(ctx) {
    const page = Number(ctx.match[1]) + 1;
    return this.botService.showActions(ctx, page);
  }

  @Action(/prev_(\d+)/)
  async prev(ctx) {
    const page = Math.max(1, Number(ctx.match[1]) - 1);
    return this.botService.showActions(ctx, page);
  }


  @Action(/action_(\d+)/)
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
📌 Nomi: ${typeof action.title === 'string'
          ? action.title
          : JSON.stringify(action.title)
        }

📝 Tavsif:
${typeof action.description === 'string'
          ? action.description
          : JSON.stringify(action.description)
        }
`,
    });
  }


  @Action(/page_(\d+)/)
  async changePage(@Ctx() ctx) {
    const page = Number(ctx.match[1]);

    if (page < 1) {
      return ctx.answerCbQuery("Bu birinchi sahifa");
    }

    return this.botService.showActions(ctx, page);
    {
    }
  }
}
