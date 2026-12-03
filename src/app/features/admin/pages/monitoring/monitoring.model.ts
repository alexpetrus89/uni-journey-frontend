/** Monitoring tools of the local stack, all behind nginx at /observability/ (administrators only). */
export type ToolId = 'grafana' | 'prometheus' | 'alloy' | 'loki';
export type ToolStatus = 'checking' | 'up' | 'down';

export interface ToolLink {
  readonly label: string;
  readonly href: string;
}

export interface MonitoringTool {
  readonly id: ToolId;
  readonly name: string;
  readonly icon: string;
  /** One line: what the tool is. */
  readonly role: string;
  /** What to look at there. */
  readonly watch: readonly string[];
  /** Readiness endpoint, through nginx. */
  readonly health: string;
  /** Null for Loki: it has no interface of its own. */
  readonly open: ToolLink | null;
  readonly links: readonly ToolLink[];
}

const BASE = '/observability';

export const LOGS_QUERY = '{service="unijourney-backend"}';

export const MONITORING_TOOLS: readonly MonitoringTool[] = [
  {
    id: 'grafana',
    name: 'Grafana',
    icon: 'fa-chart-line',
    role: 'Where you look at everything: dashboards for metrics and a search for logs.',
    watch: [
      'University dashboard: students, professors and multi-role accounts, exam bookings, grades, swaps, operations refused and why, sign-ins, late notifications.',
      'Observability dashboard: log and error rate per service, CPU, memory and network of each container, JVM heap.',
      'Explore → Loki to search the logs, Explore → Prometheus to chart any metric.',
    ],
    health: `${BASE}/grafana/api/health`,
    open: { label: 'Open Grafana', href: `${BASE}/grafana/` },
    links: [
      { label: 'University dashboard', href: `${BASE}/grafana/d/unijourney-university` },
      { label: 'Observability dashboard', href: `${BASE}/grafana/d/unijourney-observability` },
      { label: 'Explore logs', href: `${BASE}/grafana/explore` },
    ],
  },
  {
    id: 'prometheus',
    name: 'Prometheus',
    icon: 'fa-gauge-high',
    role: 'Collects the numbers: every 15 seconds it reads the backend metrics and the container statistics.',
    watch: [
      'Targets: both sources (backend actuator, cAdvisor) should be UP; DOWN means the backend is not running.',
      'UniJourney metrics: unijourney_commands_seconds (every use case, with outcome and refusal reason), unijourney_accounts, unijourney_outbox_messages.',
      'Technical metrics: http_server_requests_seconds (latency and status of every endpoint), hikaricp_connections_active, jvm_memory_used_bytes.',
    ],
    health: `${BASE}/prometheus/-/ready`,
    open: { label: 'Open Prometheus', href: `${BASE}/prometheus/` },
    links: [
      { label: 'Targets', href: `${BASE}/prometheus/targets` },
      { label: 'Query metrics', href: `${BASE}/prometheus/graph` },
    ],
  },
  {
    id: 'alloy',
    name: 'Alloy',
    icon: 'fa-diagram-project',
    role: 'Gathers the logs: the backend log files and the output of every container, then sends them to Loki.',
    watch: [
      'The pipeline graph: every component should be healthy.',
      'If logs are missing in Grafana, start here: a red component tells which source stopped.',
    ],
    health: `${BASE}/alloy/-/ready`,
    open: { label: 'Open Alloy', href: `${BASE}/alloy/` },
    links: [],
  },
  {
    id: 'loki',
    name: 'Loki',
    icon: 'fa-database',
    role: 'Stores the logs. It has no interface of its own: you search it from Grafana.',
    watch: [
      `Backend logs: ${LOGS_QUERY} in Grafana Explore.`,
      'Containers: {container="unijourney-postgres"} (or kafka, redis, nginx...).',
    ],
    health: `${BASE}/loki/ready`,
    open: null,
    links: [],
  },
];
