import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { Role } from "@/generated/prisma";

async function main() {
  const username = "admin";
  const password = "Admin@12345"; // change later

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { username },
    update: {},
    create: { username, passwordHash, role: Role.ADMIN },
  });

  console.log("✅ Admin created/verified");
  console.log("Username:", username);
  console.log("Password:", password);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
