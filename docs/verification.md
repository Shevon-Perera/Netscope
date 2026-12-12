# Starter verification

Executed in a Linux sandbox with Node.js 22.16.0 and npm 10.9.2:

| Check | Observed result |
|---|---|
| npm ci (no third-party dependencies) | Passed |
| npm run check | Passed |
| npm test | 18 passed, 0 failed |
| CLI inspect | Returned JSON; interface inventory and IPv4 routes collected |
| Native HTTP service | Health endpoint returned status ok |
| CLI diagnose against local service | TCP and HTTP passed; DNS skipped for literal address; both ICMP checks unknown in sandbox |
| YAML and IAM JSON parse | Passed basic syntax checks |
| bash -n deployment script | Passed syntax check |

ICMP unknown is not a network outage finding; the sandbox could not produce usable ping observations. Windows and Linux ping parsing were exercised with controlled fixtures, not a verified Windows host. No Docker executable, AWS account or GitHub-hosted runner was available for live tests. YAML parsing is not GitHub workflow semantic validation. Deployment, container build, Windows behavior, IAM authorization and rollback must be verified in the target environment.

## Before CV claims

- Run the CLI from native Windows and WSL and verify outputs.
- Push your repository and verify hosted CI is green; deliberately fail a test and fix it.
- Build and smoke-test the container; review permissions and costs before AWS setup.
- Execute the manual deployment workflow and verify the expected commit through SSM port forwarding. Record real results in this file.
- Explain the architecture, code and limitations in your own words. Claim only completed and verified work. Credit AI assistance as appropriate; do not fabricate commit dates or past contributions.
