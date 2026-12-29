import { registerAs } from '@nestjs/config';
import z from 'zod';

const schema = z.object({
  host: z.string().min(1),
  port: z.coerce.number(),
});

export default registerAs('coursesService', () =>
  schema.parse({
    host: process.env.COURSES_SERVICE_HOST,
    port: process.env.COURSES_SERVICE_PORT,
  }),
);
