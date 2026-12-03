import admin from "firebase-admin";
import { LastSeenEntry, Message } from "../types/chat";
import { NotFoundError } from "../utils/errors";
import { MessageStore } from "./types";

type Firestore = admin.firestore.Firestore;

function toIso(value: admin.firestore.Timestamp | Date | string | undefined): string {
  if (!value) return new Date().toISOString();
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  return value.toDate().toISOString();
}

function docToMessage(chatId: string, id: string, data: FirebaseFirestore.DocumentData): Message {
  return {
    id,
    chatId,
    senderId: data.senderId,
    text: data.text ?? "",
    createdAt: toIso(data.createdAt),
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
    deletedAt: data.deletedAt ? toIso(data.deletedAt) : null,
    readBy: (data.readBy as Record<string, string>) ?? {},
  };
}

/**
 * Firestore layout:
 *   chats/{chatId}/messages/{messageId}
 *   chats/{chatId}/lastSeen/{userId}
 */
export class FirestoreMessageStore implements MessageStore {
  constructor(private db: Firestore) {}

  private messagesCol(chatId: string) {
    return this.db.collection("chats").doc(chatId).collection("messages");
  }

  private lastSeenCol(chatId: string) {
    return this.db.collection("chats").doc(chatId).collection("lastSeen");
  }

  async createMessage(chatId: string, senderId: string, text: string): Promise<Message> {
    const ref = this.messagesCol(chatId).doc();
    const now = admin.firestore.Timestamp.now();
    const payload = {
      senderId,
      text,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      readBy: {} as Record<string, string>,
    };
    await ref.set(payload);
    return docToMessage(chatId, ref.id, payload);
  }

  async listMessages(chatId: string, limit: number): Promise<Message[]> {
    // grab a bit extra so soft-deleted rows don't eat the page; avoids a composite index
    const snap = await this.messagesCol(chatId)
      .orderBy("createdAt", "desc")
      .limit(limit * 2)
      .get();

    const msgs = snap.docs
      .map((d) => docToMessage(chatId, d.id, d.data()))
      .filter((m) => !m.deletedAt)
      .slice(0, limit);

    return msgs.reverse();
  }

  async getMessage(chatId: string, messageId: string): Promise<Message | null> {
    const snap = await this.messagesCol(chatId).doc(messageId).get();
    if (!snap.exists) return null;
    return docToMessage(chatId, snap.id, snap.data()!);
  }

  async markRead(chatId: string, messageId: string, userId: string): Promise<Message> {
    const ref = this.messagesCol(chatId).doc(messageId);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.deletedAt) {
      throw new NotFoundError("Message not found");
    }

    const readAt = new Date().toISOString();
    await ref.update({
      [`readBy.${userId}`]: readAt,
    });

    const updated = await ref.get();
    return docToMessage(chatId, updated.id, updated.data()!);
  }

  async setLastSeen(chatId: string, userId: string, messageId: string): Promise<LastSeenEntry> {
    const msg = await this.getMessage(chatId, messageId);
    if (!msg) {
      throw new NotFoundError("Message not found");
    }

    const updatedAt = new Date().toISOString();
    await this.lastSeenCol(chatId).doc(userId).set({
      messageId,
      updatedAt,
    });

    return { userId, messageId, updatedAt };
  }

  async getLastSeen(chatId: string, userId: string): Promise<LastSeenEntry | null> {
    const snap = await this.lastSeenCol(chatId).doc(userId).get();
    if (!snap.exists) return null;
    const data = snap.data()!;
    return {
      userId,
      messageId: data.messageId,
      updatedAt: data.updatedAt,
    };
  }

  async editMessage(chatId: string, messageId: string, text: string): Promise<Message> {
    const ref = this.messagesCol(chatId).doc(messageId);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.deletedAt) {
      throw new NotFoundError("Message not found");
    }

    await ref.update({
      text,
      updatedAt: admin.firestore.Timestamp.now(),
    });

    const updated = await ref.get();
    return docToMessage(chatId, updated.id, updated.data()!);
  }

  async softDeleteMessage(chatId: string, messageId: string): Promise<Message> {
    const ref = this.messagesCol(chatId).doc(messageId);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.deletedAt) {
      throw new NotFoundError("Message not found");
    }

    const now = admin.firestore.Timestamp.now();
    await ref.update({
      text: "",
      deletedAt: now,
      updatedAt: now,
    });

    const updated = await ref.get();
    return docToMessage(chatId, updated.id, updated.data()!);
  }
}
