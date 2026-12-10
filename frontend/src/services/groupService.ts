
import api from "./api";

import type {
  Conversation,
} from "../types/chat";

export type GroupAction =
  | { action: "rename"; name: string }
  | { action: "add"; memberIds: string[] }
  | { action: "remove"; memberId: string }
  | { action: "promote"; memberId: string }
  | { action: "leave" };

interface GroupResponse {
  success: boolean;
  message: string;
  left: boolean;
  conversation: Conversation | null;
}

const groupService = {
  manage: async (
    conversationId: string,
    data: GroupAction
  ) => {
    const response = await api.patch<GroupResponse>(
      `/conversations/${conversationId}/group`,
      data
    );

    return response.data;
  },
};

export default groupService;
