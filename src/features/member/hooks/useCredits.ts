"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeGrade,
  chargeCredit,
  fetchCreditBalance,
  fetchCreditTransactions,
} from "../api/credits";
import { ME_QUERY_KEY } from "./useCurrentUser";

export const CREDIT_KEY = ["credit"] as const;
const BALANCE_KEY = [...CREDIT_KEY, "balance"] as const;
const TRANSACTIONS_KEY = [...CREDIT_KEY, "transactions"] as const;

/** 잔액 · 충전 가능 금액 */
export function useCreditBalance() {
  return useQuery({ queryKey: BALANCE_KEY, queryFn: fetchCreditBalance });
}

/** 최근 크레딧 거래 (첫 쪽) */
export function useCreditTransactions(size = 10) {
  return useQuery({
    queryKey: [...TRANSACTIONS_KEY, size],
    queryFn: () => fetchCreditTransactions(0, size),
  });
}

/** 충전 · Pro 구매 뒤에는 내 정보 · 잔액 · 내역을 다시 불러온다 */
function useRefreshWallet() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: CREDIT_KEY });
  };
}

export function useChargeCredit() {
  const refresh = useRefreshWallet();
  return useMutation({ mutationFn: chargeCredit, onSuccess: refresh });
}

/** Pro 이용권 구매 (PATCH /api/members/me/grade { grade: "PRO" }) */
export function useStartPro() {
  const queryClient = useQueryClient();
  const refresh = useRefreshWallet();
  return useMutation({
    mutationFn: () => changeGrade("PRO"),
    onSuccess: (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user);
      refresh();
    },
  });
}
