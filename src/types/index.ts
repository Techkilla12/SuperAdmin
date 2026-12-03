export type LogLevel = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL' | string;

export interface TelemetryLog {
  timestamp: string;
  cluster?: string;
  service: string;
  level: LogLevel;
  trace_id?: string;
  repo?: string;
  step?: string;
  latency_ms?: number;
  message: string;
  pod_name?: string;
  namespace?: string;
}

export interface ShadowFixIncidentTrace {
  trace_id: string;
  repo?: string;
  started_at: string;
  current_step?: string;
  status: 'IN_PROGRESS' | 'RESOLVED' | 'FAILED' | 'ERROR';
  last_updated?: string;
  events?: TelemetryLog[];
}

export interface ServiceProbeResult {
  id: string;
  name: string;
  namespace: string;
  status: 'online' | 'degraded' | 'offline';
  httpStatus?: number;
  latencyMs: number;
  detail?: string;
  publicUrl?: string;
}

export interface ClusterMetricsSnapshot {
  cpuPercent: number | null;
  memoryUsedGb: number | null;
  memoryTotalGb: number | null;
  memoryPercent: number | null;
  runningPods: number | null;
  unhealthyPods: number | null;
}

export interface ClusterOverviewResponse {
  timestamp: string;
  services: ServiceProbeResult[];
  metrics: ClusterMetricsSnapshot;
  telemetryStats: {
    bufferedLogs: number;
    errorsLast1000: number;
    warningsLast1000: number;
    activeIncidents: number;
    streamOnline: boolean;
  };
  publicLinks: {
    techkillaWeb: string;
    techkillaApi: string;
    shadowfix: string;
    n8n: string;
  };
}
