// [파일 설명] antd 버튼 모양의 링크
import { Button, type ButtonProps } from "antd";
import { useHref, useLinkClickHandler } from "react-router";

// 받는 값: 옮겨 갈 앱 안 경로, 버튼 종류(기본 primary), 안의 내용
export interface ButtonLinkProps {
  to: string;
  // ButtonProps["type"]: antd 버튼의 type 속성 타입을 그대로 빌려 씁니다(인덱스 접근 타입).
  type?: ButtonProps["type"];
  children: ButtonProps["children"];
}

// <Link><Button/></Link>처럼 링크 안에 버튼을 넣으면 Tab이 두 번 멈추고
// HTML 규칙(대화형 요소 안에 대화형 요소 금지)에도 어긋나서, 링크(<a href>) 하나로 그립니다.
export function ButtonLink({ to, type = "primary", children }: ButtonLinkProps) {
  // 앱 안 경로를 실제 주소로 바꿉니다(기준 경로 포함). 마우스를 올리면 브라우저 아래에 주소가 보이고 새 탭으로도 열 수 있습니다.
  const href = useHref(to);
  // 새 탭 열기(Ctrl·⌘+클릭) 같은 기본 동작은 두고, 보통 클릭만 페이지를 새로 읽지 않는 앱 안 이동으로 바꿉니다.
  const onClick = useLinkClickHandler<HTMLElement>(to);
  return (
    // antd Button은 href를 받으면 <a>로 그립니다.
    <Button type={type} href={href} onClick={onClick}>
      {children}
    </Button>
  );
}
