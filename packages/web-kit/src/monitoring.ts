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
  const { onCLS, onINP, onLCP, onFCP, onTTFB } = await import("web-vitals");
  let report = (metric: Metric) => {
    vitals.push(metric);
  };
  if (options.dsn) {
    try {
      const Sentry = await import("@sentry/react");
      Sentry.init({
        dsn: options.dsn,
        release: options.release,
        environment: import.meta.env.MODE,
        initialScope: { tags: { app: options.app } },
        tracesSampleRate: 0,
      });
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
  for (const on of [onCLS, onINP, onLCP, onFCP, onTTFB]) on(report);
}
