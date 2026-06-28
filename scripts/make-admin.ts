/**
 * Promote (or demote) a user's role.
 *
 * Usage:
 *   npm run admin:make -- user@example.com          # promote to ADMIN
 *   npm run admin:make -- user@example.com USER      # demote back to USER
 */
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  const roleArg = (process.argv[3] || "ADMIN").toUpperCase();

  if (!email) {
    console.error("❌ Please provide an email address.");
    console.error("   Example: npm run admin:make -- you@example.com");
    process.exit(1);
  }

  if (roleArg !== "ADMIN" && roleArg !== "USER") {
    console.error(`❌ Invalid role "${roleArg}". Use ADMIN or USER.`);
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    console.error(`❌ No user found with email "${email}".`);
    console.error("   Make sure the account has registered/logged in first.");
    process.exit(1);
  }

  const user = await prisma.user.update({
    where: { email },
    data: { role: roleArg as UserRole },
  });

  console.log(`✅ ${user.email} is now ${user.role}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
