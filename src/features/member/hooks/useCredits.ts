"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chargeCredit, fetchCreditHistory, startPro } from "../api/credits";
import { ME_QUERY_KEY } from "./useCurrentUser";

export const CREDIT_HISTORY_KEY = ["credit-history"] as const;

export function useCreditHistory() {
  return useQuery({ queryKey: CREDIT_HISTORY_KEY, queryFn: fetchCreditHistory });
}

/** 충전 · Pro 신청 뒤에는 잔액(내 정보)과 내역을 다시 불러온다 */
function useRefreshWallet() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: CREDIT_HISTORY_KEY });
  };
}

export function useChargeCredit() {
  const refresh = useRefreshWallet();
  return useMutation({ mutationFn: chargeCredit, onSuccess: refresh });
}

export function useStartPro() {
  const queryClient = useQueryClient();
  const refresh = useRefreshWallet();
  return useMutation({
    mutationFn: startPro,
    onSuccess: (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user);
      refresh();
    },
  });
}
