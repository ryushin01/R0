import type { Loan, Reservation } from "@r0/domain";
import { RULES } from "@r0/domain";
import { HudButton } from "@r0/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError, useApi } from "@/shared/api";

/** 연장할 수 없는 까닭(버튼을 막을 때 함께 보여 줌) */
export function renewBlockReason(loan: Loan): string | null {
  if (loan.overdueDays > 0) return "연체 중이라 연장할 수 없습니다.";
  if (loan.renewCount >= RULES.maxRenewals) return "이미 연장했습니다.";
  if (loan.reserved) return "예약한 사람이 있어 연장할 수 없습니다.";
  return null;
}

export function RenewButton({
  loan,
  onMessage,
}: {
  loan: Loan;
  onMessage: (text: string) => void;
}) {
  const api = useApi();
  const client = useQueryClient();
  const reason = renewBlockReason(loan);
  const mutation = useMutation({
    mutationFn: () => api.renew(loan.id),
    onSuccess: async () => {
      onMessage(`「${loan.title}」 반납 예정일을 ${RULES.renewDays}일 늘렸습니다.`);
      await client.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => onMessage(e instanceof ApiError ? e.message : "연장하지 못했습니다."),
  });
  return (
    <HudButton
      size="sm"
      onClick={() => mutation.mutate()}
      disabled={Boolean(reason) || mutation.isPending}
      aria-label={`연장: 「${loan.title}」`}
      title={reason ?? undefined}
    >
      연장
    </HudButton>
  );
}

export function CancelReservationButton({
  reservation,
  onMessage,
}: {
  reservation: Reservation;
  onMessage: (text: string) => void;
}) {
  const api = useApi();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => api.cancelReservation(reservation.id),
    onSuccess: async () => {
      onMessage(`「${reservation.title}」 예약을 취소했습니다.`);
      await client.invalidateQueries({ queryKey: ["me"] });
      await client.invalidateQueries({ queryKey: ["book", reservation.bookId] });
    },
    onError: (e) => onMessage(e instanceof ApiError ? e.message : "취소하지 못했습니다."),
  });
  return (
    <HudButton
      size="sm"
      tone="danger"
      onClick={() => {
        if (window.confirm(`「${reservation.title}」 예약을 취소할까요?`)) mutation.mutate();
      }}
      disabled={mutation.isPending}
      aria-label={`취소: 「${reservation.title}」 예약`}
    >
      취소
    </HudButton>
  );
}
