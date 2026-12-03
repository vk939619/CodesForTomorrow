import { randomUUID } from "crypto";
import { LastSeenEntry, Message } from "../types/chat";
import { NotFoundError } from "../utils/errors";
import { MessageStore } from "./types";

/**
 * In-memory stand-in for Firestore.
 * Keeps the same shape so switching to the real client is just a config flip.
 */
export class MockMessageStore implements MessageStore {
  private messages = new Map<string, Message[]>();
  private lastSeen = new Map<string, LastSeenEntry>(); // key: `${chatId}:${userId}`

  private chatMessages(chatId: string): Message[] {
    if (!this.messages.has(chatId)) {
      this.messages.set(chatId, []);
    }
    return this.messages.get(chatId)!;
  }

  async createMessage(chatId: string, senderId: string, text: string): Promise<Message> {
    const now = new Date().toISOString();
    const msg: Message = {
      id: randomUUID(),
      chatId,
      senderId,
      text,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      readBy: {},
    };
    this.chatMessages(chatId).push(msg);
    return { ...msg };
  }

  async listMessages(chatId: string, limit: number): Promise<Message[]> {
    const all = this.chatMessages(chatId)
      .filter((m) => !m.deletedAt)
      .slice()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    // return newest `limit` but still ordered oldest -> newest
    return all.slice(-limit).map((m) => ({ ...m, readBy: { ...m.readBy } }));
  }

  async getMessage(chatId: string, messageId: string): Promise<Message | null> {
    const msg = this.chatMessages(chatId).find((m) => m.id === messageId);
    return msg ? { ...msg, readBy: { ...msg.readBy } } : null;
  }

  async markRead(chatId: string, messageId: string, userId: string): Promise<Message> {
    const msg = this.chatMessages(chatId).find((m) => m.id === messageId);
    if (!msg || msg.deletedAt) {
      throw new NotFoundError("Message not found");
    }
    msg.readBy[userId] = new Date().toISOString();
    return { ...msg, readBy: { ...msg.readBy } };
  }

  async setLastSeen(chatId: string, userId: string, messageId: string): Promise<LastSeenEntry> {
    const exists = await this.getMessage(chatId, messageId);
    if (!exists) {
      throw new NotFoundError("Message not found");
    }
    const entry: LastSeenEntry = {
      userId,
      messageId,
      updatedAt: new Date().toISOString(),
    };
    this.lastSeen.set(`${chatId}:${userId}`, entry);
    return { ...entry };
  }

  async getLastSeen(chatId: string, userId: string): Promise<LastSeenEntry | null> {
    const entry = this.lastSeen.get(`${chatId}:${userId}`);
    return entry ? { ...entry } : null;
  }

  async editMessage(chatId: string, messageId: string, text: string): Promise<Message> {
    const msg = this.chatMessages(chatId).find((m) => m.id === messageId);
    if (!msg || msg.deletedAt) {
      throw new NotFoundError("Message not found");
    }
    msg.text = text;
    msg.updatedAt = new Date().toISOString();
    return { ...msg, readBy: { ...msg.readBy } };
  }

  async softDeleteMessage(chatId: string, messageId: string): Promise<Message> {
    const msg = this.chatMessages(chatId).find((m) => m.id === messageId);
    if (!msg || msg.deletedAt) {
      throw new NotFoundError("Message not found");
    }
    msg.deletedAt = new Date().toISOString();
    msg.updatedAt = msg.deletedAt;
    msg.text = "";
    return { ...msg, readBy: { ...msg.readBy } };
  }
}
