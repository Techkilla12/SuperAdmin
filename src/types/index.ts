export type LogLevel = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export interface TelemetryLog {
  timestamp: string;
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
  status: 'IN_PROGRESS' | 'RESOLVED' | 'FAILED';
  last_updated?: string;
}

export interface ClusterNodeHealth {
  status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
  node_shape: string;
  region: string;
  total_ram_gb: number;
  total_ocpu: number;
  k3s_version: string;
}

export interface TechkillaServiceStatus {
  name: string;
  category: 'core' | 'ai' | 'automation' | 'infra';
  status: 'online' | 'degraded' | 'offline';
  endpoint: string;
  latency_ms: number;
  version: string;
  active_tasks: number;
}
