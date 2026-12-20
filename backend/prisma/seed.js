require("dotenv").config();

const bcrypt = require("bcrypt");
const prisma = require("../src/config/prisma");

async function main() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password) {
    throw new Error(
      "ADMIN_USERNAME, ADMIN_EMAIL, dan ADMIN_PASSWORD harus diisi di .env",
    );
  }

  const existingAdmin = await prisma.admin.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingAdmin) {
    console.log("Admin dengan username atau email tersebut sudah ada.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.admin.create({
    data: {
      username,
      email,
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`Admin demo berhasil dibuat: ${email}`);
}

main()
  .catch((error) => {
    console.error("Gagal membuat admin:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });