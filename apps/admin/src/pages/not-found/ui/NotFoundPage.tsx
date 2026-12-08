// [파일 설명] 없는 주소로 들어왔을 때의 화면(404)
import { Result } from "antd";

import { useDocumentTitle } from "@/shared/lib";
import { ButtonLink } from "@/shared/ui";

// antd Result: 상태 그림·제목·설명·버튼을 갖춘 결과 화면 컴포넌트
export function NotFoundPage() {
  useDocumentTitle("찾을 수 없는 화면");
  return (
    <Result
      status="404"
      title="SIGNAL LOST"
      subTitle="찾는 화면이 없습니다."
      // 버튼 모양 링크(링크 하나라 Tab이 한 번만 멈춤)
      extra={<ButtonLink to="/">대시보드로</ButtonLink>}
    />
  );
}
