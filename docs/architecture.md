# Architecture and study map

```mermaid
flowchart LR
  CLI[Local CLI] --> Orchestrator[Diagnosis orchestrator]
  Orchestrator --> OS[OS collector]
  Orchestrator --> Probes[ICMP DNS TCP HTTP probes]
  OS --> Contract[Observation contract]
  Probes --> Contract
  Contract --> Rules[Finding rules]
  Rules --> Report[Text or JSON report]
  Probes -. Authorized HTTP target .-> Cloud[Independent cloud probe service]
  Git[GitHub source] --> CI[Windows and Linux CI]
  CI --> Image[Docker image]
  Image --> Registry[AWS ECR]
  Registry --> Host[EC2 via SSM]
  Host --> Cloud
```

Local CLI must execute in the network environment being observed. A Windows invocation and a WSL invocation are separate snapshots; automatic cross-environment correlation is deferred. The cloud service returns only fixed JSON; it does not accept arbitrary destinations, execute commands or scan remote systems. No database or persistent agents are required initially.

## Nine study blocks

1. Git, requirements, package metadata: inspect the first commit; explain working tree vs index vs objects.
2. OS collection: compare `os.networkInterfaces()` with `Get-NetRoute` and `ip -j -4 route show`. Explain the observation contract and `execFile` (no shell). Add a normalization fixture.
3. Probes: trace ICMP through IP, explain system DNS lookup, TCP handshake and HTTP response. Test a local endpoint and a deliberately closed port.
4. Diagnosis and CLI: follow `src/cli.js` into `diagnose.js`; explain why no ICMP reply cannot prove the host is offline. Add a gateway finding test.
5. CI: explain package lock, exit status, matrix runners, check and test steps. Introduce a failing test on a feature branch, observe CI, then fix it.
6. Docker: build and run the cloud probe; explain image, process, namespaces, port mapping, health checks, logs. Break the health path and observe the smoke check.
7. AWS/CD: explain IAM OIDC, ECR digest, SSM command and smoke tests; deploy only after reviewing costs and permissions. Simulate rollback in an isolated lab.
8. Security/operations: inspect the role templates, read deployment logs, discuss single-instance downtime, firewall boundaries and credential handling.
9. Release: document what actually ran, create a demonstration, and revise CV claims to match verified work.

## Limitations

- Interface inspection enumerates address-bearing interfaces, not all hardware adapters or link state.
- IPv4 route tables are collected; route selection, policy routing, IPv6 routes and complete route-table inventory are deferred. Up to two configured default gateways are tested, not necessarily the selected route for the destination.
- Name resolution uses the OS resolver (including hosts file/cache); it is not a raw DNS-protocol analyzer. Timeout bounds the reported observation, not necessarily underlying resolver cancellation.
- Windows uses .NET Ping via PowerShell; Linux uses iputils ping. ICMP may be restricted by privileges or firewalls. Sub-millisecond censored Linux samples are not assigned invented precise values. RTT stats describe available samples only.
- TCP and HTTP may use different resolved addresses; findings are hypotheses, not guaranteed root causes. HTTP tests do not follow redirects or verify body content. HTTPS uses the runtime trust store. Reports may contain private local network details.
- No automatic WSL detection/launch, packet capture, background monitoring, authentication, external scanning, commercial service or customer validation.
- CI matrix, Docker image and AWS workflow require execution in their actual environments. Local tests and fixture tests do not establish end-to-end cloud or Windows compatibility.
