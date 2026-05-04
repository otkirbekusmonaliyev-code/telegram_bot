import { Context } from 'telegraf';

const userMenu = (ctx: Context) => ({
  reply_markup: {
    keyboard: [
      ["1️⃣ Telegram guruhga o'tish"],
      ["2️⃣ Mahsulotlarni ko'rish"],
      ["3️⃣ Aksiyadagi mahsulotlar"],
      ["4️⃣ Ma'lumot olish"],
    ],
    resize_keyboard: true,
  },
});

const adminMenu = (ctx: Context) => ({
  reply_markup: {
    keyboard: [
      ["1️⃣ Telegram guruhga o'tish"],
      ["2️⃣ Mahsulotlarni ko'rish"],
      ["⚙️ Admin Panel"],
      ["3️⃣ Aksiyadagi mahsulotlar"],
      ["4️⃣ Ma'lumot olish"],
      ["📊 Stats"],
    ],
    resize_keyboard: true,
  },
});

const superAdminMenu = (ctx: Context) => ({
  reply_markup: {
    keyboard: [
      ["1️⃣ Telegram guruhga o'tish"],
      ["2️⃣ Mahsulotlarni ko'rish"],
      ["⚙️ Admin Panel"],
      ["3️⃣ Aksiyadagi mahsulotlar"],
      ["4️⃣ Ma'lumot olish"],
      ["📊 Stats"],
      ["👑 Super Admin"],
    ],
    resize_keyboard: true,
  },
});

export const getMenuByRole = (ctx: Context) => {
  const role = (ctx.session as any)?.user?.role || 'USER';
  
  switch (role) {
    case 'SUPER_ADMIN':
      return superAdminMenu(ctx);
    case 'ADMIN':
      return adminMenu(ctx);
    default:
      return userMenu(ctx);
  }
};

export const mainMenu = getMenuByRole;
export { userMenu, adminMenu, superAdminMenu };

