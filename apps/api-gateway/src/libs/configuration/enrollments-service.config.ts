import { registerAs } from '@nestjs/config';
import z from 'zod';

const schema = z.object({
  host: z.string().min(1),
  port: z.coerce.number(),
});

export default registerAs('enrollmentsService', () =>
  schema.parse({
    host: process.env.ENROLLMENTS_SERVICE_HOST,
    port: process.env.ENROLLMENTS_SERVICE_PORT,
  }),
);
