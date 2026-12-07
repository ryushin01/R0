import { Result } from "antd";

import { useDocumentTitle } from "@/shared/lib";
import { ButtonLink } from "@/shared/ui";

export function NotFoundPage() {
  useDocumentTitle("찾을 수 없는 화면");
  return (
    <Result
      status="404"
      title="SIGNAL LOST"
      subTitle="찾는 화면이 없습니다."
      extra={<ButtonLink to="/">대시보드로</ButtonLink>}
    />
  );
}
