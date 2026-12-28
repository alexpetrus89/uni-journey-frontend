/** Monitoring tools of the local stack, all behind nginx at /observability/ (administrators only). */
export type ToolId = 'grafana' | 'prometheus' | 'alloy' | 'kafka' | 'loki';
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
    role: $localize`Where you look at everything: dashboards for metrics, a search for logs and the traces of single requests.`,
    watch: [
      $localize`Objectives dashboard: how reliable the application is for its users, and how many errors the 28-day objectives still allow.`,
      $localize`University dashboard: students, professors and multi-role accounts, exam bookings, grades, swaps, operations refused and why, sign-ins, late notifications.`,
      $localize`Observability dashboard: log and error rate per service, CPU, memory and network of each container, JVM heap.`,
      $localize`Explore → Loki to search the logs, Explore → Prometheus to chart any metric, Explore → Tempo to follow one request (a trace id in a log line opens its trace).`,
    ],
    health: `${BASE}/grafana/api/health`,
    open: { label: $localize`Open Grafana`, href: `${BASE}/grafana/` },
    links: [
      { label: $localize`Objectives dashboard`, href: `${BASE}/grafana/d/unijourney-slo` },
      { label: $localize`University dashboard`, href: `${BASE}/grafana/d/unijourney-university` },
      { label: $localize`Observability dashboard`, href: `${BASE}/grafana/d/unijourney-observability` },
      { label: $localize`Explore logs`, href: `${BASE}/grafana/explore` },
    ],
  },
  {
    id: 'prometheus',
    name: 'Prometheus',
    icon: 'fa-gauge-high',
    role: $localize`Collects the numbers: every 15 seconds it reads the backend metrics, the container statistics, Redis and RabbitMQ.`,
    watch: [
      $localize`Targets: every source (backend actuator, cAdvisor, Redis, RabbitMQ) should be UP; DOWN means that service is not running.`,
      $localize`UniJourney metrics: unijourney_commands_seconds (every use case, with outcome and refusal reason), unijourney_accounts, unijourney_outbox_messages.`,
      $localize`Technical metrics: http_server_requests_seconds (latency and status of every endpoint), hikaricp_connections_active, jvm_memory_used_bytes.`,
    ],
    health: `${BASE}/prometheus/-/ready`,
    open: { label: $localize`Open Prometheus`, href: `${BASE}/prometheus/` },
    links: [
      { label: $localize`Targets`, href: `${BASE}/prometheus/targets` },
      { label: $localize`Query metrics`, href: `${BASE}/prometheus/graph` },
    ],
  },
  {
    id: 'alloy',
    name: 'Alloy',
    icon: 'fa-diagram-project',
    role: $localize`Gathers the logs: the backend log files and the output of every container, then sends them to Loki.`,
    watch: [
      $localize`The pipeline graph: every component should be healthy.`,
      $localize`If logs are missing in Grafana, start here: a red component tells which source stopped.`,
    ],
    health: `${BASE}/alloy/-/ready`,
    open: { label: $localize`Open Alloy`, href: `${BASE}/alloy/` },
    links: [],
  },
  {
    id: 'kafka',
    name: 'Kafka UI',
    icon: 'fa-layer-group',
    role: $localize`Looks inside Kafka: the topics that carry the domain events from the outbox to the notifications, and who reads them.`,
    watch: [
      $localize`Topic unijourney.domain-events: the events published by the outbox, one message per event.`,
      $localize`Topic unijourney.domain-events.dlt: events no handler could process. It should stay empty: a message here is a notification that was never delivered.`,
      $localize`Consumers: the lag of unijourney-domain-events-consumer should stay near zero; if it grows, the backend is not keeping up or is not running.`,
    ],
    health: `${BASE}/kafka/actuator/health`,
    open: { label: $localize`Open Kafka UI`, href: `${BASE}/kafka/` },
    links: [
      { label: $localize`Topics`, href: `${BASE}/kafka/ui/clusters/unijourney/all-topics` },
      { label: $localize`Consumers`, href: `${BASE}/kafka/ui/clusters/unijourney/consumer-groups` },
    ],
  },
  {
    id: 'loki',
    name: 'Loki',
    icon: 'fa-database',
    role: $localize`Stores the logs. It has no interface of its own: you search it from Grafana.`,
    watch: [
      $localize`Backend logs: ${LOGS_QUERY} in Grafana Explore.`,
      $localize`Containers: {container="unijourney-postgres"} (or kafka, redis, nginx...).`,
    ],
    health: `${BASE}/loki/ready`,
    open: null,
    links: [],
  },
];
