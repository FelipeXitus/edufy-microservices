import { registerAs } from '@nestjs/config';
import z from 'zod';

const schema = z.object({
  url: z.string().min(1),
  usersQueue: z.string().min(1),
});

export default registerAs('rabbitmq', () =>
  schema.parse({
    url: process.env.RABBITMQ_URL,
    usersQueue: process.env.RABBITMQ_USERS_QUEUE,
  }),
);
