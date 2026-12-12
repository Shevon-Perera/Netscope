# Architecture decisions

- ADR-001: on-demand collection; agents are future work.
- ADR-002: fresh observations for active investigations; persistence deferred.
- ADR-003: platform-specific collectors with a normalized contract.
- ADR-004 (initial scope): developer/self-use; commercial validation later.
- ADR-005: integrate established packet analyzers in a future release; no packet capture here.
- ADR-006 (starter assumption, subject to owner review): local modular CLI and independently deployable cloud probe. This is a two-component distributed design, not a full microservices platform. Avoid extra network boundaries until independent scaling or ownership warrants them.
- ADR-007: JavaScript ES modules; TypeScript migration deferred.
