import { MiddlewareFn } from 'telegraf';
import { Context } from 'telegraf';
import { UserService } from '../modules/user/user.service';

export const roleMiddleware = (userService: UserService): MiddlewareFn<Context> => {
  return async (ctx, next) => {
    if (ctx.from) {
      const user = await userService.findOrCreate(ctx.from.id);
      (ctx as any).session = (ctx as any).session || {};
      (ctx as any).session.user = user;
    }
    await next();
  };
};

