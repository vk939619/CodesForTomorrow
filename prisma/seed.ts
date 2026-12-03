import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // wipe so re-running seed is predictable
  await prisma.chatMember.deleteMany();
  await prisma.chat.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: { name: "Alice", email: "alice@example.com" },
  });
  const bob = await prisma.user.create({
    data: { name: "Bob", email: "bob@example.com" },
  });
  const carol = await prisma.user.create({
    data: { name: "Carol", email: "carol@example.com" },
  });

  console.log("Seeded users:");
  console.log({ alice: alice.id, bob: bob.id, carol: carol.id });
  console.log("\nTry creating a chat between alice & bob with POST /chat/create");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
