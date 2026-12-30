// Generated Kysely schema types for enrollments-api (run `npm run codegen` to regenerate)

import type { ColumnType } from 'kysely';

export type Generated<T> =
  T extends ColumnType<infer S, infer I, infer U>
    ? ColumnType<S, I | undefined, U>
    : ColumnType<T, T | undefined, T>;

export type Numeric = ColumnType<string, number | string, number | string>;
export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface EnrollmentsEnrollments {
  id: Generated<string>;
  enrolledAt: Generated<Timestamp>;
  studentSubId: string;
  courseId: string;
  status: string;
  pricePaid: Numeric;
  courseTitle: string;
  studentName: string;
}

export interface DB {
  'enrollments.enrollments': EnrollmentsEnrollments;
}
