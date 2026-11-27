export interface CoverageThresholds {
  lines: number;
  statements: number;
  functions: number;
  branches: number;
}

export function coverage(
  thresholds: CoverageThresholds,
  options?: { include?: string[]; exclude?: string[] },
): {
  provider: "v8";
  include: string[];
  exclude: string[];
  reporter: string[];
  reportsDirectory: string;
  thresholds: CoverageThresholds;
};
