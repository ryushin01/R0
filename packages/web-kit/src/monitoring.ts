// 화면 오류(Sentry)와 성능 지표(web-vitals). Sentry는 DSN이 있을 때만 불러오고, 닿지 않아도 화면에 영향이 없다.
import type { Metric } from "web-vitals";

export interface MonitoringOptions {
  dsn: string | undefined;
  app: "search" | "admin";
  release?: string;
}

const vitals: Metric[] = [];

/** 측정한 Web Vitals(개발 도구·E2E에서 읽기용) */
export function collectedVitals(): readonly Metric[] {
  return vitals;
}

export async function initMonitoring(options: MonitoringOptions): Promise<void> {
  // web-vitals는 동적 import로 따로 받아 첫 화면 JS에 넣지 않습니다.
  const { onCLS, onINP, onLCP, onFCP, onTTFB } = await import("web-vitals");
  let report = (metric: Metric) => {
    vitals.push(metric);
  };
  // DSN이 있을 때만 Sentry를 내려받습니다(없으면 Sentry 코드는 아예 받지 않음).
  if (options.dsn) {
    try {
      const Sentry = await import("@sentry/react");
      Sentry.init({
        dsn: options.dsn,
        release: options.release,
        environment: import.meta.env.MODE,
        initialScope: { tags: { app: options.app } },
        // 성능 추적(trace)은 끄고 오류만 모읍니다.
        tracesSampleRate: 0,
      });
      // Sentry가 있으면 지표를 Sentry 측정값으로도 보냅니다. CLS는 단위가 없는 점수입니다.
      report = (metric) => {
        vitals.push(metric);
        Sentry.setMeasurement(
          metric.name,
          metric.value,
          metric.name === "CLS" ? "" : "millisecond",
        );
      };
    } catch (error) {
      console.warn("[monitoring] Sentry를 불러오지 못했습니다.", error);
    }
  }
  // 지표 다섯 가지를 모두 같은 report로 받습니다.
  for (const on of [onCLS, onINP, onLCP, onFCP, onTTFB]) on(report);
}
