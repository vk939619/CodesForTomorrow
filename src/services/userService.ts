import { prisma } from "../db/prisma";
import { BadRequestError, NotFoundError } from "../utils/errors";

export async function assertUsersExist(userIds: string[]) {
  const unique = [...new Set(userIds)];
  const found = await prisma.user.findMany({
    where: { id: { in: unique } },
    select: { id: true },
  });

  if (found.length !== unique.length) {
    const missing = unique.filter((id) => !found.some((u) => u.id === id));
    throw new NotFoundError(`User(s) not found: ${missing.join(", ")}`);
  }
}

export async function createUser(name: string, email: string) {
  if (!name?.trim() || !email?.trim()) {
    throw new BadRequestError("name and email are required");
  }

  return prisma.user.create({
    data: { name: name.trim(), email: email.trim().toLowerCase() },
  });
}

export async function listUsers() {
  return prisma.user.findMany({ orderBy: { createdAt: "asc" } });
}
