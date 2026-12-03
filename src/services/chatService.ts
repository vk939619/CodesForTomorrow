import { ChatType } from "@prisma/client";
import { prisma } from "../db/prisma";
import { BadRequestError, ForbiddenError, NotFoundError } from "../utils/errors";
import { assertUsersExist } from "./userService";

export async function createOrGetDirectChat(userAid: string, userBid: string) {
  if (!userAid || !userBid) {
    throw new BadRequestError("userAid and userBid are required");
  }
  if (userAid === userBid) {
    throw new BadRequestError("Cannot create a chat with yourself");
  }

  await assertUsersExist([userAid, userBid]);

  // look for an existing DIRECT chat that has exactly these two members
  const existing = await prisma.chat.findFirst({
    where: {
      type: ChatType.DIRECT,
      AND: [
        { members: { some: { userId: userAid } } },
        { members: { some: { userId: userBid } } },
      ],
    },
    include: { members: true },
  });

  if (existing && existing.members.length === 2) {
    return { chatId: existing.id, created: false };
  }

  const chat = await prisma.chat.create({
    data: {
      type: ChatType.DIRECT,
      members: {
        create: [
          { userId: userAid, role: "member" },
          { userId: userBid, role: "member" },
        ],
      },
    },
  });

  return { chatId: chat.id, created: true };
}

export async function createGroupChat(name: string, memberIds: string[], createdBy: string) {
  if (!name?.trim()) {
    throw new BadRequestError("Group name is required");
  }
  if (!Array.isArray(memberIds) || memberIds.length < 1) {
    throw new BadRequestError("At least one memberId is required (besides creator)");
  }

  const allMembers = [...new Set([createdBy, ...memberIds])];
  if (allMembers.length < 2) {
    throw new BadRequestError("A group needs at least 2 unique members");
  }

  await assertUsersExist(allMembers);

  const chat = await prisma.chat.create({
    data: {
      type: ChatType.GROUP,
      name: name.trim(),
      members: {
        create: allMembers.map((userId) => ({
          userId,
          role: userId === createdBy ? "admin" : "member",
        })),
      },
    },
    include: { members: true },
  });

  return {
    chatId: chat.id,
    name: chat.name,
    members: chat.members.map((m) => m.userId),
  };
}

export async function addMemberToGroup(chatId: string, userId: string, requestedBy: string) {
  const chat = await getChatOrThrow(chatId);
  if (chat.type !== ChatType.GROUP) {
    throw new BadRequestError("Only group chats support adding members");
  }

  const requester = chat.members.find((m) => m.userId === requestedBy);
  if (!requester || requester.role !== "admin") {
    throw new ForbiddenError("Only group admins can add members");
  }

  await assertUsersExist([userId]);

  const already = chat.members.some((m) => m.userId === userId);
  if (already) {
    throw new BadRequestError("User is already in this group");
  }

  await prisma.chatMember.create({
    data: { chatId, userId, role: "member" },
  });

  return { chatId, userId, added: true };
}

export async function getChatOrThrow(chatId: string) {
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: { members: true },
  });
  if (!chat) {
    throw new NotFoundError("Chat not found");
  }
  return chat;
}

export async function assertChatMember(chatId: string, userId: string) {
  const membership = await prisma.chatMember.findUnique({
    where: { chatId_userId: { chatId, userId } },
  });
  if (!membership) {
    throw new ForbiddenError("User is not a member of this chat");
  }
  return membership;
}

export async function listUserChats(userId: string) {
  await assertUsersExist([userId]);

  const memberships = await prisma.chatMember.findMany({
    where: { userId },
    include: {
      chat: {
        include: {
          members: {
            select: { userId: true, role: true, joinedAt: true },
          },
        },
      },
    },
    orderBy: { joinedAt: "desc" },
  });

  return memberships.map((m) => ({
    chatId: m.chat.id,
    type: m.chat.type,
    name: m.chat.name,
    createdAt: m.chat.createdAt,
    members: m.chat.members.map((mem) => ({
      userId: mem.userId,
      role: mem.role,
    })),
  }));
}
