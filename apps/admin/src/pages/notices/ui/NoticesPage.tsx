import type { FeedItem } from "@r0/domain";
import { noticeSchema } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Col, Form, Input, Popconfirm, Radio, Row, Tag } from "antd";
import { useState } from "react";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader, SimpleList } from "@/shared/ui";

const KIND: Record<FeedItem["kind"], { text: string; color: string }> = {
  notice: { text: "공지", color: "processing" },
  event: { text: "행사", color: "magenta" },
  new_arrival: { text: "신착", color: "success" },
};

/** 소식: 앱 피드에 올라가는 공지·행사(신착은 도서 들이기에서 자동) */
export function NoticesPage() {
  useDocumentTitle("소식");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ kind: "notice" | "event"; title: string; body: string }>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const feed = useQuery({ queryKey: keys.feed, queryFn: () => api.feed() });
  const post = useMutation({
    mutationFn: (v: { kind: "notice" | "event"; title: string; body: string }) => api.postNotice(v),
    onSuccess: async () => {
      void message.success("소식을 올렸습니다. 이용자 앱 피드에 바로 보입니다.");
      form.resetFields();
      await client.invalidateQueries({ queryKey: keys.feed });
    },
    onError: (e) => void message.error(errorMessage(e, "올리지 못했습니다.")),
  });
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
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title={<CardTitle>새 소식</CardTitle>} variant="outlined">
            <Form
              form={form}
              layout="vertical"
              requiredMark={false}
              initialValues={{ kind: "notice" }}
              onFinish={(values) => {
                const parsed = noticeSchema.safeParse(values);
                if (!parsed.success) {
                  const next: Record<string, string> = {};
                  for (const i of parsed.error.issues) next[String(i.path[0])] ??= i.message;
                  setErrors(next);
                  return;
                }
                setErrors({});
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
                validateStatus={errors.title ? "error" : undefined}
                help={errors.title}
              >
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
            <SimpleList
              loading={feed.isPending}
              items={feed.data}
              itemKey={(item) => item.id}
              empty="올라간 소식이 없습니다."
              render={(item) => (
                <>
                  <div style={{ flex: 1 }}>
                    <strong>
                      <Tag color={KIND[item.kind].color}>{KIND[item.kind].text}</Tag> {item.title}
                    </strong>
                    <p style={{ margin: "4px 0 0", opacity: 0.85 }}>
                      {formatDate(item.publishedAt)} · {item.body}
                    </p>
                  </div>
                  <Popconfirm
                    title="이 소식을 지울까요?"
                    okText="지우기"
                    cancelText="닫기"
                    onConfirm={() => remove.mutate(item.id)}
                  >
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
