export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string; // ISO
  updatedAt?: string;
  deletedAt?: string | null;
  // userId -> ISO timestamp of when they marked it read
  readBy: Record<string, string>;
}

export interface LastSeenEntry {
  userId: string;
  messageId: string;
  updatedAt: string;
}

export interface CreateChatBody {
  userAid: string;
  userBid: string;
}

export interface SendMessageBody {
  senderId: string;
  text: string;
}

export interface MarkReadBody {
  userId: string;
}

export interface LastSeenBody {
  userId: string;
  messageId: string;
}

export interface CreateGroupBody {
  name: string;
  memberIds: string[];
  createdBy: string;
}

export interface EditMessageBody {
  userId: string;
  text: string;
}

export interface DeleteMessageBody {
  userId: string;
}
