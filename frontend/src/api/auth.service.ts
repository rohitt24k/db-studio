import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from ".";
import type { T_Api_Success_Res } from "./api.types";
import { storedTokens } from "@/utils/storedTokens";
import { queryClient } from "@/utils/queryClient";

export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginResult = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    status: string;
  };
};

export const authService = {

  useLogin: () => {
    return useMutation({
      mutationKey: ["auth", "login"],
      mutationFn: async (body: LoginPayload) => {
        const res = await api.post("/auth/login", body);
        const data = res.data as T_Api_Success_Res<LoginResult>;

        console.log(`this is the login data -> `, data);

        storedTokens.accessToken.setToken(data.result.accessToken);
        storedTokens.refreshToken.setToken(data.result.refreshToken);

        return data.result;
      },
    });
  },

  useLogout: () => {
    return useMutation({
      mutationKey: ["auth", "logout"],
      mutationFn: async () => {
        await api.post("/auth/logout");
      },
      onSettled: () => {
        storedTokens.accessToken.removeToken();
        storedTokens.refreshToken.removeToken();
        queryClient.clear();
        window.location.replace("/");
      },
    });
  },

  useChangePassword: () => {
    return useMutation({
      mutationKey: ["change-password"],
      mutationFn: async (body: { currentPassword: string; newPassword: string }) => {
        const res = await api.post(`/auth/change-password`, body);
        return res.data as T_Api_Success_Res<null>;
      },
    });
  },
  useForgotPassword: () => {
    return useMutation({
      mutationKey: ["forgot-password"],
      mutationFn: async (body: { email: string }) => {
        const res = await api.post(`/auth/forgot-password`, body);
        return res.data as T_Api_Success_Res<null>;
      },
    });
  },
  useResetPassword: () => {
    return useMutation({
      mutationKey: ["reset-password"],
      mutationFn: async (body: { token: string; password: string }) => {
        const res = await api.post(`/auth/reset-password`, body);
        return res.data as T_Api_Success_Res<null>;
      },
    });
  },
  useResendVerification: () => {
    return useMutation({
      mutationKey: ["resend-verification"],
      mutationFn: async (body: { email: string }) => {
        const res = await api.post(`/auth/resend-verification`, body);
        return res.data as T_Api_Success_Res<null>;
      },
    });
  },
  useVerifyTokenInfo: (token: string) => {
    return useQuery({
      queryKey: ["verify-token", token],
      queryFn: async () => {
        const res = await api.get(`/auth/verify-token/${token}`);
        const data = res.data as T_Api_Success_Res<{
          type: string;
          email: string;
          name: string;
          hasPassword: boolean;
          userStatus: string;
        }>;
        return data.result;
      },
      enabled: !!token,
      retry: false,
    });
  },

  useMagicLinkLogin: () => {
    return useMutation({
      mutationKey: ["magic-link-login"],
      mutationFn: async (body: { token: string }) => {
        const res = await api.post(`/auth/magic-link-login`, body);
        const data = res.data as T_Api_Success_Res<{
          accessToken: string;
          refreshToken: string;
        }>;

        storedTokens.accessToken.setToken(data.result.accessToken);
        storedTokens.refreshToken.setToken(data.result.refreshToken);

        return data.result;
      },
    });
  },

}

