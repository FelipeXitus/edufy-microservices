import { registerAs } from '@nestjs/config';
import z from 'zod';

const schema = z.object({
  host: z.string().min(1),
  port: z.coerce.number(),
});

export default registerAs('supportService', () =>
  schema.parse({
    host: process.env.SUPPORT_SERVICE_HOST,
    port: process.env.SUPPORT_SERVICE_PORT,
  }),
);
