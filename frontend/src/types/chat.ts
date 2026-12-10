
export interface ChatUser {
  _id: string;
  name: string;
  username: string;
  avatar: string;
  bio: string;
  status: "online" | "offline" | "away" | "busy";
  lastSeen: string;
}

export interface LastMessage {
  _id: string;
  content: string;
  sender: string;
  type: "text" | "image" | "file";
  createdAt: string;
  isDeleted: boolean;
}

export interface Conversation {
  _id: string;
  type: "private" | "group";
  name: string;
  avatar: string;
  members: ChatUser[];
  admins: string[];
  lastMessage: LastMessage | null;
  lastMessageAt: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserSearchResponse {
  success: boolean;
  users: ChatUser[];
}

export interface ConversationResponse {
  success: boolean;
  message?: string;
  conversation: Conversation;
}

export interface ConversationsResponse {
  success: boolean;
  conversations: Conversation[];
  pagination: Pagination;
}

export interface MessageAttachment {
  url: string;
  publicId: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export interface MessageReadReceipt {
  user: string;
  readAt: string;
}

export interface Message {
  _id: string;
  conversation: string;
  sender: string;
  content: string;
  type: "text" | "image" | "file";
  attachment: MessageAttachment | null;
  replyTo: string | null;
  readBy: MessageReadReceipt[];
  clientMessageId: string;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MessagesResponse {
  success: boolean;
  messages: Message[];
  pagination: {
    hasMore: boolean;
    nextCursor: string | null;
  };
}

export interface SendMessageData {
  content: string;
  clientMessageId: string;
}

export interface SendMessageResponse {
  success: boolean;
  message: Message;
  duplicate: boolean;
}
