import { checkinSchema, checkoutSchema } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Form, Input, Row, Tag } from "antd";
import { useState } from "react";

import { ApiError, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader, SimpleList } from "@/shared/ui";

interface LogLine {
  id: string;
  kind: "대출" | "반납";
  text: string;
  tone: "success" | "warning" | "error";
}

type Fields = Record<string, string>;

/** 대출·반납 데스크. 바코드 리더처럼 등록번호를 입력하고 Enter로 처리한다. */
export function CirculationPage() {
  useDocumentTitle("대출·반납 데스크");
  const api = useApi();
  const client = useQueryClient();
  const [log, setLog] = useState<LogLine[]>([]);
  const [outErrors, setOutErrors] = useState<Fields>({});
  const [inErrors, setInErrors] = useState<Fields>({});
  const [cardNo, setCardNo] = useState("");
  const [outForm] = Form.useForm<{ cardNo: string; copyId: string }>();
  const [inForm] = Form.useForm<{ copyId: string }>();

  const patron = useQuery({
    queryKey: keys.patrons(cardNo),
    queryFn: () => api.patrons(cardNo),
    enabled: /^\d{8}$/.test(cardNo),
  });
  const found = patron.data?.find((p) => p.cardNo === cardNo);

  const push = (line: Omit<LogLine, "id">) =>
    setLog((prev) => [{ ...line, id: crypto.randomUUID() }, ...prev].slice(0, 12));
  const refresh = () => client.invalidateQueries({ queryKey: ["circulation"] });

  const checkout = useMutation({
    mutationFn: (body: { cardNo: string; copyId: string }) => api.checkout(body),
    onSuccess: async (loan) => {
      push({
        kind: "대출",
        tone: "success",
        text: `${loan.patronName} · 「${loan.title}」(${loan.copyId}) · ${formatDate(loan.dueAt)}까지`,
      });
      outForm.setFieldValue("copyId", "");
      await refresh();
    },
    onError: (e) => {
      const err = e instanceof ApiError ? e : null;
      setOutErrors(err?.fields ?? {});
      push({ kind: "대출", tone: "error", text: err?.message ?? "대출하지 못했습니다." });
    },
  });

  const checkin = useMutation({
    mutationFn: (copyId: string) => api.checkin(copyId),
    onSuccess: async ({ loan, heldFor }) => {
      const late =
        loan.overdueDays > 0
          ? ` · ${loan.overdueDays}일 연체(대출 정지 ${loan.overdueDays}일)`
          : "";
      const hold = heldFor
        ? ` · 예약자 ${heldFor.patronName}님에게 보관하세요(예약 선반)`
        : " · 서가로";
      push({
        kind: "반납",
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
                help={
                  outErrors.cardNo ??
                  (found
                    ? `${found.name} · 대출 ${found.activeLoans ?? 0}권${found.overdueLoans ? ` · 연체 ${found.overdueLoans}권` : ""}${found.status === "suspended" ? " · 대출 정지 중" : ""}`
                    : "예) 20260001")
                }
              >
                <Input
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
