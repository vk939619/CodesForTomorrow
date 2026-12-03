import { LastSeenEntry, Message } from "../types/chat";

export interface MessageStore {
  createMessage(chatId: string, senderId: string, text: string): Promise<Message>;
  listMessages(chatId: string, limit: number): Promise<Message[]>;
  getMessage(chatId: string, messageId: string): Promise<Message | null>;
  markRead(chatId: string, messageId: string, userId: string): Promise<Message>;
  setLastSeen(chatId: string, userId: string, messageId: string): Promise<LastSeenEntry>;
  getLastSeen(chatId: string, userId: string): Promise<LastSeenEntry | null>;
  editMessage(chatId: string, messageId: string, text: string): Promise<Message>;
  softDeleteMessage(chatId: string, messageId: string): Promise<Message>;
}
