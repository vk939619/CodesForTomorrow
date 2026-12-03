import { getMessageStore } from "../firestore";
import { BadRequestError, ForbiddenError } from "../utils/errors";
import { assertChatMember, getChatOrThrow } from "./chatService";

export async function sendMessage(chatId: string, senderId: string, text: string) {
  if (!senderId) {
    throw new BadRequestError("senderId is required");
  }
  if (!text?.trim()) {
    throw new BadRequestError("text is required");
  }

  await getChatOrThrow(chatId);
  await assertChatMember(chatId, senderId);

  const store = getMessageStore();
  return store.createMessage(chatId, senderId, text.trim());
}

export async function getMessages(chatId: string, limit = 50) {
  const parsed = Number(limit);
  const safeLimit = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 200) : 50;

  await getChatOrThrow(chatId);
  return getMessageStore().listMessages(chatId, safeLimit);
}

export async function markMessageRead(chatId: string, messageId: string, userId: string) {
  if (!userId) {
    throw new BadRequestError("userId is required");
  }

  await getChatOrThrow(chatId);
  await assertChatMember(chatId, userId);

  return getMessageStore().markRead(chatId, messageId, userId);
}

export async function updateLastSeen(chatId: string, userId: string, messageId: string) {
  if (!userId || !messageId) {
    throw new BadRequestError("userId and messageId are required");
  }

  await getChatOrThrow(chatId);
  await assertChatMember(chatId, userId);

  return getMessageStore().setLastSeen(chatId, userId, messageId);
}

export async function getLastSeen(chatId: string, userId: string) {
  await getChatOrThrow(chatId);
  await assertChatMember(chatId, userId);
  return getMessageStore().getLastSeen(chatId, userId);
}

export async function editMessage(
  chatId: string,
  messageId: string,
  userId: string,
  text: string
) {
  if (!text?.trim()) {
    throw new BadRequestError("text is required");
  }

  await getChatOrThrow(chatId);
  await assertChatMember(chatId, userId);

  const store = getMessageStore();
  const existing = await store.getMessage(chatId, messageId);
  if (!existing || existing.deletedAt) {
    throw new BadRequestError("Message not found");
  }
  if (existing.senderId !== userId) {
    throw new ForbiddenError("Only the sender can edit this message");
  }

  return store.editMessage(chatId, messageId, text.trim());
}

export async function deleteMessage(chatId: string, messageId: string, userId: string) {
  await getChatOrThrow(chatId);
  await assertChatMember(chatId, userId);

  const store = getMessageStore();
  const existing = await store.getMessage(chatId, messageId);
  if (!existing || existing.deletedAt) {
    throw new BadRequestError("Message not found");
  }
  if (existing.senderId !== userId) {
    throw new ForbiddenError("Only the sender can delete this message");
  }

  return store.softDeleteMessage(chatId, messageId);
}
