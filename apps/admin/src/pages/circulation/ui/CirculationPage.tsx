// [파일 설명] 대출·반납 데스크. 바코드 리더처럼 등록번호를 입력하고 Enter로 처리하며, 이번 근무의 처리 기록을 아래에 쌓습니다.
// 대출·반납 입력 규칙(이용증 8자리·등록번호 꼴)은 서버와 같은 스키마로 확인합니다.
import { checkinSchema, checkoutSchema } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Form, Input, Row, Tag } from "antd";
import { useState } from "react";

import { ApiError, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader, SimpleList } from "@/shared/ui";

// 처리 기록 한 줄: 대출/반납, 내용, 색(성공·주의·실패)
interface LogLine {
  id: string;
  kind: "대출" | "반납";
  text: string;
  tone: "success" | "warning" | "error";
}

type Fields = Record<string, string>;

export function CirculationPage() {
  useDocumentTitle("대출·반납 데스크");
  const api = useApi();
  const client = useQueryClient();
  // 이번 근무 처리 기록(새로 고침하면 사라지는 화면 상태)
  const [log, setLog] = useState<LogLine[]>([]);
  // 대출 폼·반납 폼의 칸별 오류를 따로 둡니다.
  const [outErrors, setOutErrors] = useState<Fields>({});
  const [inErrors, setInErrors] = useState<Fields>({});
  // 입력 중인 이용증 번호(이용자 미리 보기에 씀)
  const [cardNo, setCardNo] = useState("");
  const [outForm] = Form.useForm<{ cardNo: string; copyId: string }>();
  const [inForm] = Form.useForm<{ copyId: string }>();

  // 이용증 번호가 8자리가 되면(enabled) 그 이용자를 찾아 이름·대출 현황을 칸 아래에 미리 보여 줍니다.
  const patron = useQuery({
    queryKey: keys.patrons(cardNo),
    queryFn: () => api.patrons(cardNo),
    enabled: /^\d{8}$/.test(cardNo),
  });
  const found = patron.data?.find((p) => p.cardNo === cardNo);

  // 기록을 맨 위에 더하고 최근 12줄만 남깁니다. crypto.randomUUID()로 줄마다 겹치지 않는 key를 만듭니다(시각으로 만들면 같은 밀리초에 겹칠 수 있음).
  // Omit<LogLine, "id">: id만 뺀 타입(id는 여기서 만들어 붙임)
  const push = (line: Omit<LogLine, "id">) =>
    setLog((prev) => [{ ...line, id: crypto.randomUUID() }, ...prev].slice(0, 12));
  // 대출·반납이 바뀌면 관련 목록을 모두 새로 받습니다.
  const refresh = () => client.invalidateQueries({ queryKey: ["circulation"] });

  const checkout = useMutation({
    mutationFn: (body: { cardNo: string; copyId: string }) => api.checkout(body),
    onSuccess: async (loan) => {
      push({
        kind: "대출",
        tone: "success",
        text: `${loan.patronName} · 「${loan.title}」(${loan.copyId}) · ${formatDate(loan.dueAt)}까지`,
      });
      // 다음 책을 바로 찍을 수 있게 등록번호 칸만 비웁니다(같은 이용자가 여러 권 빌리는 경우가 많음).
      outForm.setFieldValue("copyId", "");
      await refresh();
    },
    // 서버가 칸별 오류(fields)를 주면 그 칸 아래에 보이고, 기록에도 실패 줄을 남깁니다.
    onError: (e) => {
      const err = e instanceof ApiError ? e : null;
      setOutErrors(err?.fields ?? {});
      push({ kind: "대출", tone: "error", text: err?.message ?? "대출하지 못했습니다." });
    },
  });

  const checkin = useMutation({
    mutationFn: (copyId: string) => api.checkin(copyId),
    // 서버는 반납한 대출과, 예약자가 있으면 그 사람(heldFor)을 돌려줍니다.
    onSuccess: async ({ loan, heldFor }) => {
      // 연체였으면 그 일수만큼 대출 정지된다는 안내를 붙입니다.
      const late =
        loan.overdueDays > 0
          ? ` · ${loan.overdueDays}일 연체(대출 정지 ${loan.overdueDays}일)`
          : "";
      // 예약자가 있으면 예약 선반으로, 없으면 서가로 보내라고 알려 줍니다.
      const hold = heldFor
        ? ` · 예약자 ${heldFor.patronName}님에게 보관하세요(예약 선반)`
        : " · 서가로";
      push({
        kind: "반납",
        // 연체·예약 보관처럼 사서가 챙길 일이 있으면 주의(노란) 색
        tone: loan.overdueDays > 0 || heldFor ? "warning" : "success",
        text: `「${loan.title}」(${loan.copyId})${late}${hold}`,
      });
      inForm.resetFields();
      await refresh();
    },
    onError: (e) => {
      const err = e instanceof ApiError ? e : null;
      setInErrors(err?.fields ?? {});
      push({ kind: "반납", tone: "error", text: err?.message ?? "반납하지 못했습니다." });
    },
  });

  return (
    <>
      <PageHeader
        label="Desk · Circulation"
        title="대출·반납 데스크"
        description="이용증 번호(8자리)와 책 등록번호(R0-000000)를 입력하세요. 예약 보관 중인 책은 예약한 이용자만 빌릴 수 있습니다."
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<CardTitle>대출</CardTitle>} variant="outlined">
            <Form
              name="checkout"
              form={outForm}
              layout="vertical"
              requiredMark={false}
              onFinish={(values) => {
                // 서버와 같은 스키마로 먼저 확인하고, 틀리면 칸마다 첫 오류만 보입니다.
                const parsed = checkoutSchema.safeParse(values);
                if (!parsed.success) {
                  const next: Fields = {};
                  for (const i of parsed.error.issues) next[String(i.path[0])] ??= i.message;
                  setOutErrors(next);
                  return;
                }
                setOutErrors({});
                checkout.mutate(parsed.data);
              }}
            >
              <Form.Item
                label="이용증 번호"
                name="cardNo"
                validateStatus={outErrors.cardNo ? "error" : undefined}
                // 오류가 없으면 칸 아래에 이용자 미리 보기(이름·대출·연체·정지)나 입력 예시를 보입니다.
                help={
                  outErrors.cardNo ??
                  (found
                    ? `${found.name} · 대출 ${found.activeLoans ?? 0}권${found.overdueLoans ? ` · 연체 ${found.overdueLoans}권` : ""}${found.status === "suspended" ? " · 대출 정지 중" : ""}`
                    : "예) 20260001")
                }
              >
                <Input
                  // 휴대폰·태블릿에서 숫자 자판을 띄웁니다. autoComplete="off": 브라우저 자동 완성이 바코드 입력을 방해하지 않게 합니다.
                  inputMode="numeric"
                  autoComplete="off"
                  onChange={(e) => setCardNo(e.target.value.trim())}
                />
              </Form.Item>
              <Form.Item
                label="등록번호"
                name="copyId"
                validateStatus={outErrors.copyId ? "error" : undefined}
                help={outErrors.copyId ?? "예) R0-000003"}
              >
                <Input autoComplete="off" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={checkout.isPending} block>
                대출 처리
              </Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<CardTitle>반납</CardTitle>} variant="outlined">
            <Form
              name="checkin"
              form={inForm}
              layout="vertical"
              requiredMark={false}
              onFinish={(values) => {
                const parsed = checkinSchema.safeParse(values);
                if (!parsed.success) {
                  setInErrors({
                    copyId: parsed.error.issues[0]?.message ?? "등록번호를 확인하세요.",
                  });
                  return;
                }
                setInErrors({});
                checkin.mutate(parsed.data.copyId);
              }}
            >
              <Form.Item
                label="등록번호"
                name="copyId"
                validateStatus={inErrors.copyId ? "error" : undefined}
                help={inErrors.copyId ?? "반납할 책의 등록번호"}
              >
                <Input autoComplete="off" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={checkin.isPending} block>
                반납 처리
              </Button>
            </Form>
            <Alert
              style={{ marginTop: 16 }}
              type="info"
              showIcon
              title="연체 반납은 연체한 날만큼 대출이 정지되고, 예약자가 있으면 3일 동안 보관합니다."
            />
          </Card>
        </Col>
      </Row>
      <Card
        title={<CardTitle>이번 근무 처리 기록</CardTitle>}
        variant="outlined"
        style={{ marginTop: 16 }}
      >
        {/* role="log" + aria-live="polite": 새 기록이 더해질 때마다 스크린리더가 그 줄을 읽어 줍니다. */}
        <div role="log" aria-live="polite" aria-label="처리 기록">
          <SimpleList
            items={log}
            itemKey={(line) => line.id}
            empty="아직 처리한 일이 없습니다."
            render={(line) => (
              <span>
                <Tag color={line.tone}>{line.kind}</Tag> {line.text}
              </span>
            )}
          />
        </div>
      </Card>
    </>
  );
}
