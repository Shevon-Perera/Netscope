# NetScope — network diagnostics lab

**Status:** v0.1.0-alpha.1, local starter implementation. Cloud deployment and hosted CI have not yet been verified. Educational project first; commercial demand remains unvalidated.

NetScope helps developers collect evidence about connectivity from a specific Windows or Linux environment. It combines local network configuration, bounded connectivity checks and conservative diagnostic findings in text or JSON. An independently deployable HTTP probe provides a controlled service for learning container and cloud delivery.

## Quick start

Requires Node.js 22 or 24, npm, and (on Linux/WSL) `iproute2` and `iputils-ping`. On Windows use native Windows Node.js and PowerShell; running Node in WSL observes WSL, not Windows. No third-party npm dependencies are required.

```bash
npm ci
npm run check
npm test
node src/cli.js inspect
node src/cli.js inspect --json
```

Start the controlled service in one terminal:

```bash
npm start
```

In another terminal:

```bash
node src/cli.js diagnose http://127.0.0.1:8080/v1/probe --count 1 --timeout 1000
```

Use `--json` for the complete diagnostic report. `node src/cli.js --help` describes the interface. To test another endpoint, substitute an HTTP(S) URL you are authorized to test; do not supply credentials, query strings or fragments. Diagnostic failures are returned as observations, not process failures; CLI exit 1 indicates an invocation/internal error. Reports may include private interface and route information; do not publish unsanitized output.

On Windows and WSL, run the same CLI separately and compare observations manually. Automatic cross-environment orchestration is future work.

## Container lab

```bash
docker build -t netscope-probe:local .
docker run --rm -p 127.0.0.1:8080:8080 netscope-probe:local
```

Stop the native Node server first if it is using port 8080. The cloud service runs as a non-root user and has fixed `/health` and `/v1/probe` routes. It does not perform remote scans or shell commands.

## CI/CD and cloud

- `.github/workflows/ci.yml`: syntax checks, automated tests on a Windows/Linux × Node 22/24 matrix, plus Docker build and smoke test.
- `.github/workflows/deploy.yml`: manually triggered, main-only, environment-gated delivery to AWS; verifies the source, builds/tests the image, publishes to ECR, deploys a digest using SSM and verifies the running commit. No resources are provisioned automatically by pushing the repository.
- [AWS lab setup, access controls and teardown](docs/aws-demo.md). Read before provisioning. The demo is private to an authorized SSM session; its local tunnel is not a direct Internet reachability test.

## Project structure

```text
src/cli.js           CLI and display formatting
src/collectors/      OS network inventory and route adapters
src/core/            Observation contract, process runner, probes, diagnosis
src/cloud/           Independent HTTP probe service
test/                Unit, fixture and local integration tests
scripts/             Syntax verification
deploy/              EC2 container replacement and IAM examples
.github/workflows/   CI and opt-in deployment
docs/               Requirements, ADRs, architecture, study and AWS guides
```

## Evidence and limitations

See [local verification](docs/verification.md), [architecture and nine-commit study guide](docs/architecture.md), [requirements](docs/requirements.md) and [ADR register](docs/adr/0001-foundation.md). No production, commercial, public endpoint, real Windows execution, hosted CI or AWS success is asserted by the starter. Packet capture, automatic multi-environment correlation, persistence, dashboard, distributed agents and advanced diagnostics are planned rather than implemented. No license has been selected; review and select one before public redistribution.

The nine commits are development checkpoints created together for this starter, not a record of nine historical days of personal work. Review, modify, run and understand the code before representing it as your own engineering experience.
