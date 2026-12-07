import type { Loan, Reservation } from "@r0/domain";
import { renewBlockReason, RULES } from "@r0/domain";
import { HudButton } from "@r0/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { errorMessage, keys, useApi } from "@/shared/api";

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
      await client.invalidateQueries({ queryKey: keys.me });
    },
    onError: (e) => onMessage(errorMessage(e, "연장하지 못했습니다.")),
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
      await client.invalidateQueries({ queryKey: keys.me });
      await client.invalidateQueries({ queryKey: keys.book(reservation.bookId) });
    },
    onError: (e) => onMessage(errorMessage(e, "취소하지 못했습니다.")),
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
