import { registerAs } from '@nestjs/config';
import z from 'zod';

const schema = z.object({
  host: z.string().min(1),
  port: z.coerce.number(),
});

export default registerAs('usersService', () =>
  schema.parse({
    host: process.env.USERS_SERVICE_HOST,
    port: process.env.USERS_SERVICE_PORT,
  }),
);
