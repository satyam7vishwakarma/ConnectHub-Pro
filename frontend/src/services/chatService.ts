
import api from "./api";

import type {
  UserSearchResponse,
  ConversationResponse,
  ConversationsResponse,
  MessagesResponse,
  SendMessageData,
  SendMessageResponse,
} from "../types/chat";

const chatService = {
  /* USER SEARCH */

  searchUsers: async (search: string) => {
    const response =
      await api.get<UserSearchResponse>(
        "/users/search",
        {
          params: { search },
        }
      );

    return response.data;
  },

  /* PRIVATE CHAT */

  createPrivateConversation: async (
    userId: string
  ) => {
    const response =
      await api.post<ConversationResponse>(
        "/conversations/private",
        { userId }
      );

    return response.data;
  },

  /* CREATE GROUP */

  createGroup: async (
    name: string,
    memberIds: string[]
  ) => {
    const response =
      await api.post<ConversationResponse>(
        "/conversations/group",
        {
          name,
          memberIds,
        }
      );

    return response.data;
  },

  /* GET CONVERSATIONS */

  getConversations: async (
    page = 1,
    limit = 30
  ) => {
    const response =
      await api.get<ConversationsResponse>(
        "/conversations",
        {
          params: { page, limit },
        }
      );

    return response.data;
  },

  /* SINGLE CONVERSATION */

  getConversationById: async (
    id: string
  ) => {
    const response =
      await api.get<ConversationResponse>(
        `/conversations/${id}`
      );

    return response.data;
  },

  /* MESSAGE HISTORY */

  getMessages: async (
    conversationId: string,
    before?: string,
    limit = 50
  ) => {
    const response =
      await api.get<MessagesResponse>(
        `/conversations/${conversationId}/messages`,
        {
          params: { before, limit },
        }
      );

    return response.data;
  },

  /* SEND MESSAGE */

  sendMessage: async (
    conversationId: string,
    data: SendMessageData
  ) => {
    const response =
      await api.post<SendMessageResponse>(
        `/conversations/${conversationId}/messages`,
        data
      );

    return response.data;
  },
};

export default chatService;
