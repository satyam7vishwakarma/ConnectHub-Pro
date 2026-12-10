
import api from "./api";

import type {
  SendMessageResponse,
} from "../types/chat";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const validateAttachment = (
  file: File
): string | null => {
  if (!file.size) {
    return "This file is empty";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "Maximum file size is 10 MB";
  }

  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return "This file type is not supported";
  }

  return null;
};

const attachmentService = {
  upload: async (
    conversationId: string,
    file: File,
    content: string,
    clientMessageId: string,
    onProgress?: (progress: number) => void,
    signal?: AbortSignal
  ) => {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("content", content);
    formData.append(
      "clientMessageId",
      clientMessageId
    );

    const response =
      await api.post<SendMessageResponse>(
        `/conversations/${conversationId}/attachments`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },

          timeout: 120000,

          signal,

          onUploadProgress: (event) => {
            if (event.total) {
              const progress = Math.round(
                (event.loaded * 100) /
                  event.total
              );

              onProgress?.(
                Math.min(progress, 99)
              );
            }
          },
        }
      );

    onProgress?.(100);

    return response.data;
  },

  getBlob: async (
    conversationId: string,
    messageId: string,
    signal?: AbortSignal
  ): Promise<Blob> => {
    const response = await api.get<Blob>(
      `/conversations/${conversationId}/attachments/${messageId}`,
      {
        responseType: "blob",
        timeout: 120000,
        signal,
      }
    );

    return response.data;
  },

  download: async (
    conversationId: string,
    messageId: string,
    fileName: string
  ) => {
    const blob = await attachmentService.getBlob(
      conversationId,
      messageId
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = fileName || "attachment";

    document.body.appendChild(link);

    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  },
};

export default attachmentService;
