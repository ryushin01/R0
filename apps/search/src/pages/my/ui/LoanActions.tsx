// [파일 설명] 내 서재의 동작 버튼: 대출 연장, 예약 취소. 결과는 부모가 넘긴 onMessage로 화면 안내(role="status")에 알립니다.
import type { Loan, Reservation } from "@r0/domain";
// renewBlockReason: 연장할 수 없는 까닭을 돌려주는 공용 규칙(서버도 같은 함수로 거절). RULES: 대출 기간·연장 일수 같은 숫자
import { renewBlockReason, RULES } from "@r0/domain";
import { HudButton } from "@r0/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { errorMessage, keys, useApi } from "@/shared/api";

// 연장 버튼. props 타입을 따로 이름 붙이지 않고 그 자리에 적었습니다(인라인 타입).
export function RenewButton({
  loan,
  onMessage,
}: {
  loan: Loan;
  onMessage: (text: string) => void;
}) {
  const api = useApi();
  const client = useQueryClient();
  // 연장할 수 없으면 까닭 문구, 있으면 null. 버튼을 막고 마우스를 올리면 까닭을 보여 줍니다.
  const reason = renewBlockReason(loan);
  const mutation = useMutation({
    // 서버(또는 브라우저 안 데모)에 연장을 요청합니다.
    mutationFn: () => api.renew(loan.id),
    // 성공하면 안내 문구를 띄우고 "me"로 시작하는 캐시(내 대출·예약·정보)를 모두 새로 받습니다.
    onSuccess: async () => {
      onMessage(`「${loan.title}」 반납 예정일을 ${RULES.renewDays}일 늘렸습니다.`);
      await client.invalidateQueries({ queryKey: keys.me });
    },
    // 실패하면 서버가 보낸 까닭(예: 다른 이용자가 예약한 책)을 안내합니다.
    onError: (e) => onMessage(errorMessage(e, "연장하지 못했습니다.")),
  });
  return (
    <HudButton
      size="sm"
      onClick={() => mutation.mutate()}
      // 까닭이 있거나 요청 중이면 누를 수 없습니다. Boolean()은 문자열·null을 true/false로 바꿉니다.
      disabled={Boolean(reason) || mutation.isPending}
      // 화면에는 "연장"만 보이지만 목록에 버튼이 여럿이라, 화면 낭독기에는 어느 책인지 함께 읽어 줍니다.
      aria-label={`연장: 「${loan.title}」`}
      // title: 마우스를 올리면 막힌 까닭이 말풍선으로 보입니다(문구는 목록에도 글로 함께 적혀 있음).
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
      // 예약이 바뀌면 내 서재와 그 책의 상세(대기 인원)가 달라지므로 두 캐시를 새로 받습니다.
      await client.invalidateQueries({ queryKey: keys.me });
      await client.invalidateQueries({ queryKey: keys.book(reservation.bookId) });
    },
    onError: (e) => onMessage(errorMessage(e, "취소하지 못했습니다.")),
  });
  return (
    <HudButton
      size="sm"
      // tone="danger": 되돌리기 어려운 동작임을 색으로도 알립니다.
      tone="danger"
      onClick={() => {
        // 실수로 누르는 것을 막으려고 브라우저 기본 확인 창으로 한 번 더 묻습니다.
        if (window.confirm(`「${reservation.title}」 예약을 취소할까요?`)) mutation.mutate();
      }}
      disabled={mutation.isPending}
      aria-label={`취소: 「${reservation.title}」 예약`}
    >
      취소
    </HudButton>
  );
}
