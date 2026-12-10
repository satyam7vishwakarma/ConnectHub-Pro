
import api from "./api";
import type { User } from "../types/auth";

interface ProfileResponse {
  success: boolean;
  message: string;
  user: User;
}

interface PasswordResponse {
  success: boolean;
  message: string;
}

export interface UpdateProfileData {
  name: string;
  bio: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const profileService = {
  updateProfile: async (data: UpdateProfileData) => {
    const response = await api.patch<ProfileResponse>(
      "/auth/profile",
      data
    );

    return response.data;
  },

  uploadAvatar: async (file: File) => {
    const formData = new FormData();

    formData.append("avatar", file);

    const response = await api.post<ProfileResponse>(
      "/auth/avatar",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 60000,
      }
    );

    return response.data;
  },

  removeAvatar: async () => {
    const response = await api.delete<ProfileResponse>(
      "/auth/avatar"
    );

    return response.data;
  },

  changePassword: async (data: ChangePasswordData) => {
    const response = await api.patch<PasswordResponse>(
      "/auth/change-password",
      data
    );

    return response.data;
  },
};

export default profileService;
