"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMe } from "../api/me";
import { ME_QUERY_KEY } from "./useCurrentUser";

/** 내 정보 수정. 성공하면 캐시를 바로 바꿔 헤더 메뉴·목록에도 반영된다 */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (user) => queryClient.setQueryData(ME_QUERY_KEY, user),
  });
}
