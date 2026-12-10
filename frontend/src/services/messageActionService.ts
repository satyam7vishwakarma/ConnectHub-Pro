
import api from "./api";

import type {
  SendMessageResponse,
} from "../types/chat";

const messageActionService = {
  reply: async (
    conversationId: string,
    messageId: string,
    content: string,
    clientMessageId: string
  ) => {
    const response =
      await api.post<SendMessageResponse>(
        `/conversations/${conversationId}/messages/${messageId}/reply`,
        {
          content,
          clientMessageId,
        }
      );

    return response.data;
  },

  edit: async (
    conversationId: string,
    messageId: string,
    content: string
  ) => {
    const response =
      await api.patch<SendMessageResponse>(
        `/conversations/${conversationId}/messages/${messageId}`,
        {
          content,
        }
      );

    return response.data;
  },

  remove: async (
    conversationId: string,
    messageId: string
  ) => {
    const response =
      await api.delete<SendMessageResponse>(
        `/conversations/${conversationId}/messages/${messageId}`
      );

    return response.data;
  },
};

export default messageActionService;
