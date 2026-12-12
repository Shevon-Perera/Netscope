# NS-001 — Initial product requirements

Reduce the repetitive work of investigating connectivity failures from developer environments. Collect local interface and route evidence; run explicit, bounded connectivity tests; report findings without claiming certainty. Support Windows and Linux (including WSL as a distinct observation point). No passive capture, scanning ranges, credentials collection, or automatic remediation in this release. A separately deployed fixed-response HTTP service provides an owned test target. The educational goal precedes commercial validation.

Acceptance: runnable CLI, structured observations, deterministic tests, Windows/Linux CI configuration, containerized HTTP service, an opt-in AWS deployment workflow, setup and limitations documentation. Cloud and cross-platform execution require verification on the actual target environments.
