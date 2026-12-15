"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "../api/me";

export const ME_QUERY_KEY = ["me"] as const;

/**
 * 로그인한 회원 정보. data가 null이면 비로그인.
 * 메뉴 드로어 · 목록 가격 · 내 프로필이 모두 이 값을 같이 쓴다.
 */
export function useCurrentUser() {
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: fetchMe });
}
