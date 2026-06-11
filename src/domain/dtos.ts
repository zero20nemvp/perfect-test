import { z } from "zod";

export const BookDto = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  author: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
});
export type BookDto = z.infer<typeof BookDto>;

export const CartItemDto = z.object({
  bookId: z.string().min(1),
  qty: z.number().int().min(1),
});
export type CartItemDto = z.infer<typeof CartItemDto>;

export const CartDto = z.object({
  id: z.string().min(1),
  items: z.array(CartItemDto),
});
export type CartDto = z.infer<typeof CartDto>;

export const OrderLineDto = z.object({
  bookId: z.string().min(1),
  qty: z.number().int().min(1),
  unitPriceCents: z.number().int().nonnegative(),
});
export type OrderLineDto = z.infer<typeof OrderLineDto>;

export const OrderDto = z.object({
  id: z.string().min(1),
  cartId: z.string().min(1),
  totalCents: z.number().int().nonnegative(),
  createdAt: z.date(),
  lines: z.array(OrderLineDto),
});
export type OrderDto = z.infer<typeof OrderDto>;
