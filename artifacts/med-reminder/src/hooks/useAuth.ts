import { useGetMe } from "@workspace/api-client-react";

export function useAuth() {
  const { data: user, isLoading, error } = useGetMe();
  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
  };
}
