# AWS demo deployment (opt-in)

**Not deployed or billed by this repository.** AWS account access and permission are required. This is a small single-instance lab, not a production architecture. Read the billing estimates in your selected region before provisioning: EC2, storage, public IPv4 addresses, ECR and data transfer can incur charges. Budgets are alerts, not hard spending caps. Stop/delete resources when finished. Do not expose the demo directly to the Internet. Use Systems Manager port forwarding instead.

## 1. Prepare AWS

1. Choose a region and create a budget alert. Enable MFA on your account and avoid root credentials for daily work.
2. Create a private ECR repository named `netscope-probe` with immutable tags and scanning enabled. Set an appropriate image retention policy. The workflow publishes linux/amd64 images.
3. Launch a small x86_64 Amazon Linux 2023 EC2 instance in a VPC with outbound HTTPS connectivity to SSM and ECR (including S3 for image layers). A public subnet with public IPv4 and **no inbound security-group rules** is a simple lab option; it is billable. Private subnets require an appropriate outbound route or VPC endpoints and may be more expensive. Require IMDSv2, encrypt the EBS volume, and attach an instance role with `AmazonSSMManagedInstanceCore` and ECR pull permissions (template below). No SSH inbound port is required.
4. Confirm the host appears as an online managed node in Systems Manager. Open a Session Manager shell (your operator identity needs separately authorized session permissions), and run:

```bash
sudo dnf install -y docker curl python3
sudo systemctl enable --now docker
sudo docker version
aws --version
```

The AWS CLI and SSM agent are normally included in the Amazon Linux 2023 AMI; verify both rather than assuming. Install the official AWS CLI if missing. The deployment script runs as root via SSM, not as your local user. Restrict the host to this lab workload.

## 2. GitHub federation

Create an IAM OIDC provider for `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`. Create a dedicated deploy role with the trust and permission examples in `deploy/iam/` (replace ACCOUNT, REGION, OWNER, REPO and INSTANCE with your actual values; use the same region and account for ECR and EC2). The host role and GitHub deploy role are separate. The GitHub role can run shell commands on this specific EC2 instance; that is powerful access, so protect main and the demo environment, require trusted reviewers if available, and never use it on shared or production servers. Review and pin third-party action versions to verified commit SHAs before real production use; the starter uses documented release tags.

In your repository Settings → Environments, create `demo`. Restrict deployments to `main` and enable required reviewers where available. Add these environment variables (not secret values):

| Variable | Example |
|---|---|
| AWS_REGION | ap-south-1 (choose your own) |
| AWS_ROLE_ARN | arn:aws:iam::ACCOUNT:role/netscope-github-demo |
| ECR_REPOSITORY | netscope-probe |
| INSTANCE_ID | i-... |

No long-lived AWS access keys belong in GitHub or source code. The OIDC trust must restrict the subject to your exact repository and environment. See the [GitHub OIDC guide](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws) and [AWS SSM Run Command](https://docs.aws.amazon.com/systems-manager/latest/userguide/run-command.html).

## 3. Deploy and verify

Push main, check CI, then manually run **Deliver and deploy probe to AWS** from Actions on main. It reruns tests on Windows and Linux, builds and smoke-tests an image, publishes a unique tag to ECR, resolves the digest, and asks SSM to replace the instance container. The replacement is checked against the expected commit SHA. On normal startup/health failure, it attempts to restore the previous container. The approach incurs a brief interruption and is not atomic: interrupted commands or host crashes may require manual recovery. Never claim zero downtime or production rollback guarantees.

To verify from your laptop, install AWS CLI and the Session Manager plugin, authenticate with an operator role allowed to start a port-forwarding session to this instance, and run:

```bash
aws ssm start-session --target i-REPLACE --region REGION \
  --document-name AWS-StartPortForwardingSession \
  --parameters '{"portNumber":["8080"],"localPortNumber":["18080"]}'
```

In a second terminal:

```bash
curl http://127.0.0.1:18080/health
node src/cli.js diagnose http://127.0.0.1:18080/v1/probe --json
```

This verifies the remote application through an authorized tunnel. The CLI sees a local TCP endpoint and ICMP loopback; those results **do not measure the EC2 instance's direct Internet reachability**. For a later direct public test endpoint, design TLS, access restrictions, abuse limits and costs before opening ports.

On the host: `sudo docker ps`, `sudo docker logs --tail 50 netscope-probe`, `sudo docker inspect netscope-probe`. Logs are local, structured, size-limited and omit user-supplied paths. CloudWatch shipping, alarms, TLS and high availability are future work.

## 4. Tear down

End sessions, terminate the dedicated EC2 instance, verify attached storage and public IP resources are released, remove the ECR images/repository when no longer required, and remove unused IAM roles/provider (do not remove a shared provider). Check billing afterward. Do not perform destructive operations on shared infrastructure.
