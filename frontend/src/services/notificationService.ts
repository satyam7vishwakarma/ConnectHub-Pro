import api from "./api";

export interface UnreadCount {
  conversationId: string;
  unreadCount: number;
}

export interface UnreadCountsResponse {
  success: boolean;
  totalUnread: number;
  unreadConversations: number;
  counts: UnreadCount[];
}

const notificationService = {
  getUnreadCounts: async () => {
    const response = await api.get<UnreadCountsResponse>(
      "/conversations/unread-counts"
    );

    return response.data;
  },
};

export default notificationService;
