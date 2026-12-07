// 업무 오류. 라우터가 HTTP 상태 코드와 한국어 메시지로 바꾼다.
export type ErrorCode =
  "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict" | "unavailable";

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  unavailable: 503,
};

// Error를 상속해 throw·catch와 스택 추적을 그대로 쓰면서 오류 종류(code)·칸별 오류(fields)를 더합니다.
export class DomainError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fields: Record<string, string> | undefined;

  constructor(code: ErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    // 로그에서 일반 Error와 구별되게 이름을 붙입니다.
    this.name = "DomainError";
    this.code = code;
    this.status = STATUS[code];
    this.fields = fields;
  }
}
