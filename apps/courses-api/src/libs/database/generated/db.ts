// Generated Kysely schema types for courses-api (run `npm run codegen` to regenerate)

import type { ColumnType } from 'kysely';

export type Generated<T> =
  T extends ColumnType<infer S, infer I, infer U>
    ? ColumnType<S, I | undefined, U>
    : ColumnType<T, T | undefined, T>;

export type Numeric = ColumnType<string, number | string, number | string>;
export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface CoursesCourses {
  id: Generated<string>;
  title: string;
  description: string;
  price: Numeric;
  instructorSubId: string;
  instructorName: string;
  instructorAvatar: string | null;
  createdAt: Generated<Timestamp>;
  updatedAt: Generated<Timestamp>;
}

export interface DB {
  'courses.courses': CoursesCourses;
}
