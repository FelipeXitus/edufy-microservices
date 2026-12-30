import { type Kysely } from 'kysely';

const CONSTRAINT_NAME = 'users_sub_id_unique';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .withSchema('users')
    .alterTable('users')
    .alterColumn('sub_id', (col) => col.setNotNull())
    .execute();

  await db.schema
    .withSchema('users')
    .alterTable('users')
    .addUniqueConstraint(CONSTRAINT_NAME, ['sub_id'])
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema
    .withSchema('users')
    .alterTable('users')
    .dropConstraint(CONSTRAINT_NAME)
    .execute();

  await db.schema
    .withSchema('users')
    .alterTable('users')
    .alterColumn('sub_id', (col) => col.dropNotNull())
    .execute();
}
