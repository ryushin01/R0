import { Button, Result } from "antd";
import { Link } from "react-router";

import { useDocumentTitle } from "@/shared/lib";

export function NotFoundPage() {
  useDocumentTitle("찾을 수 없는 화면");
  return (
    <Result
      status="404"
      title="SIGNAL LOST"
      subTitle="찾는 화면이 없습니다."
      extra={
        <Link to="/">
          <Button type="primary">대시보드로</Button>
        </Link>
      }
    />
  );
}
