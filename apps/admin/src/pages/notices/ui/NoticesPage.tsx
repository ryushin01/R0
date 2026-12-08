// [파일 설명] 소식: 이용자 앱 피드에 올라가는 공지·행사를 쓰고 지웁니다(신착 소식은 도서 들이기에서 자동으로 올라감).
import type { FeedItem } from "@r0/domain";
// 소식 입력 규칙(제목·내용 길이 등)은 서버와 같은 zod 스키마로 확인합니다.
import { noticeSchema } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Col, Form, Input, Popconfirm, Radio, Row, Tag } from "antd";
import { useState } from "react";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader, SimpleList } from "@/shared/ui";

// 소식 종류별 태그 문구와 색
const KIND: Record<FeedItem["kind"], { text: string; color: string }> = {
  notice: { text: "공지", color: "processing" },
  event: { text: "행사", color: "magenta" },
  new_arrival: { text: "신착", color: "success" },
};

export function NoticesPage() {
  useDocumentTitle("소식");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  // antd 폼을 다룰 손잡이(값 지우기 등). 제네릭으로 폼 값의 모양을 알려 줍니다.
  const [form] = Form.useForm<{ kind: "notice" | "event"; title: string; body: string }>();
  // 칸별 오류 문구({ title: "…" } 꼴)
  const [errors, setErrors] = useState<Record<string, string>>({});
  const feed = useQuery({ queryKey: keys.feed, queryFn: () => api.feed() });
  // 소식 올리기
  const post = useMutation({
    mutationFn: (v: { kind: "notice" | "event"; title: string; body: string }) => api.postNotice(v),
    onSuccess: async () => {
      void message.success("소식을 올렸습니다. 이용자 앱 피드에 바로 보입니다.");
      // 올렸으면 입력칸을 비웁니다.
      form.resetFields();
      await client.invalidateQueries({ queryKey: keys.feed });
    },
    onError: (e) => void message.error(errorMessage(e, "올리지 못했습니다.")),
  });
  // 소식 지우기(실패하면 알림)
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteNotice(id),
    onSuccess: async () => {
      void message.success("소식을 지웠습니다.");
      await client.invalidateQueries({ queryKey: keys.feed });
    },
    onError: (e) => void message.error(errorMessage(e, "지우지 못했습니다.")),
  });

  return (
    <>
      <PageHeader
        label="Broadcast · News"
        title="소식"
        description="공지와 행사를 올리면 이용자 앱의 피드에 나옵니다."
      />
      {/* antd 격자: 넓은 화면(lg)에서 쓰기 10칸 + 목록 14칸(전체 24칸), 좁으면 한 줄씩 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          {/* 카드 제목을 h2로(스크린리더의 제목 탐색에 잡히게) */}
          <Card title={<CardTitle>새 소식</CardTitle>} variant="outlined">
            <Form
              form={form}
              layout="vertical"
              // 필수 표시(*)는 숨깁니다(두 칸 모두 필수라 따로 표시하지 않음).
              requiredMark={false}
              initialValues={{ kind: "notice" }}
              // 제출하면 서버와 같은 스키마로 먼저 확인합니다.
              onFinish={(values) => {
                const parsed = noticeSchema.safeParse(values);
                if (!parsed.success) {
                  const next: Record<string, string> = {};
                  // 칸마다 첫 오류만 남깁니다(??=: 비어 있을 때만 넣기).
                  for (const i of parsed.error.issues) next[String(i.path[0])] ??= i.message;
                  setErrors(next);
                  return;
                }
                setErrors({});
                // 확인을 통과한 값(파싱 결과)만 서버로 보냅니다.
                post.mutate(parsed.data);
              }}
            >
              <Form.Item label="종류" name="kind">
                <Radio.Group
                  options={[
                    { value: "notice", label: "공지" },
                    { value: "event", label: "행사" },
                  ]}
                />
              </Form.Item>
              <Form.Item
                label="제목"
                name="title"
                // 오류가 있으면 antd가 칸을 빨갛게 하고 help 문구를 칸 아래에 연결해 보여 줍니다.
                validateStatus={errors.title ? "error" : undefined}
                help={errors.title}
              >
                {/* showCount: 몇 자 썼는지 보여 줍니다. */}
                <Input maxLength={80} showCount />
              </Form.Item>
              <Form.Item
                label="내용"
                name="body"
                validateStatus={errors.body ? "error" : undefined}
                help={errors.body}
              >
                <Input.TextArea rows={5} maxLength={2000} showCount />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={post.isPending} block>
                올리기
              </Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card title={<CardTitle>올라간 소식</CardTitle>} variant="outlined">
            {/* 의미 있는 목록(ul/li)으로 올라간 소식을 보입니다. */}
            <SimpleList
              loading={feed.isPending}
              items={feed.data}
              itemKey={(item) => item.id}
              empty="올라간 소식이 없습니다."
              render={(item) => (
                <>
                  <div style={{ flex: 1 }}>
                    <strong>
                      {/* 종류 태그와 제목 */}
                      <Tag color={KIND[item.kind].color}>{KIND[item.kind].text}</Tag> {item.title}
                    </strong>
                    <p style={{ margin: "4px 0 0", opacity: 0.85 }}>
                      {formatDate(item.publishedAt)} · {item.body}
                    </p>
                  </div>
                  {/* 지우기 전에 한 번 묻습니다. */}
                  <Popconfirm
                    title="이 소식을 지울까요?"
                    okText="지우기"
                    cancelText="닫기"
                    onConfirm={() => remove.mutate(item.id)}
                  >
                    {/* 어느 소식을 지우는지 스크린리더가 알 수 있게 합니다. */}
                    <Button size="small" danger aria-label={`「${item.title}」 지우기`}>
                      지우기
                    </Button>
                  </Popconfirm>
                </>
              )}
            />
          </Card>
        </Col>
      </Row>
    </>
  );
}
