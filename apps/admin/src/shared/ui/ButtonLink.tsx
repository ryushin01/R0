import { Button, type ButtonProps } from "antd";
import { useHref, useLinkClickHandler } from "react-router";

export interface ButtonLinkProps {
  /** 옮겨 갈 앱 안 경로 */
  to: string;
  type?: ButtonProps["type"];
  children: ButtonProps["children"];
}

/**
 * antd 버튼 모양의 링크. `<Link><Button/></Link>`처럼 링크 안에 버튼을 넣으면 Tab이 두 번 멈추고
 * HTML 규칙(대화형 요소 안에 대화형 요소 금지)에도 어긋나서, 링크(`<a href>`) 하나로 그린다.
 */
export function ButtonLink({ to, type = "primary", children }: ButtonLinkProps) {
  const href = useHref(to);
  // 새 탭 열기(Ctrl·⌘+클릭) 같은 기본 동작은 두고, 보통 클릭만 앱 안 이동으로 바꾼다.
  const onClick = useLinkClickHandler<HTMLElement>(to);
  return (
    <Button type={type} href={href} onClick={onClick}>
      {children}
    </Button>
  );
}
