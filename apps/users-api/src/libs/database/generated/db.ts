// Generated Kysely schema types for users-api (run `npm run codegen` to regenerate)

import type { ColumnType } from 'kysely';

export type Generated<T> =
  T extends ColumnType<infer S, infer I, infer U>
    ? ColumnType<S, I | undefined, U>
    : ColumnType<T, T | undefined, T>;

export type Json = JsonValue;
export type JsonArray = JsonValue[];
export type JsonObject = {
  [x: string]: JsonValue | undefined;
};
export type JsonPrimitive = boolean | number | string | null;
export type JsonValue = JsonArray | JsonObject | JsonPrimitive;

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface UsersUsers {
  subId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  role: string | null;
  biography: string | null;
  interests: Generated<Json | null>;
  profilePictureUrl: string | null;
  createdAt: Generated<Timestamp>;
  updatedAt: Generated<Timestamp>;
}

export interface DB {
  'users.users': UsersUsers;
}
