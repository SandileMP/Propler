# OpenClaw extended-stable, ARM64 browser variant, pinned by digest.
FROM ghcr.io/openclaw/openclaw:2026.11.35-browser@sha256:7b8a6432dcf9e8952e323b1702003d66d62e6594be16d08c04026a1f0a2f5efd

USER root
ARG TERRAFORM_VERSION=1.14.3
ARG TERRAFORM_SHA256=fb5b004070e5e438214a74ddca321c22246f799e5cbe1ee9df582528e953f8cc
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl git jq openssh-client pandoc poppler-utils unzip \
  && curl -fsSLo /tmp/tf.zip "https://releases.hashicorp.com/terraform/${TERRAFORM_VERSION}/terraform_${TERRAFORM_VERSION}_linux_arm64.zip" \
  && echo "${TERRAFORM_SHA256}  /tmp/tf.zip" | sha256sum -c - \
  && unzip -q /tmp/tf.zip terraform -d /usr/local/bin \
  && curl -fsSLo /tmp/aws.zip https://awscli.amazonaws.com/awscli-exe-linux-aarch64.zip \
  && unzip -q /tmp/aws.zip -d /tmp && /tmp/aws/install \
  && rm -rf /tmp/tf.zip /tmp/aws /tmp/aws.zip /var/lib/apt/lists/*

COPY --chmod=755 entrypoint.sh /usr/local/bin/openclaw-entrypoint
COPY --chmod=755 backup.sh /usr/local/bin/openclaw-backup
COPY render.mjs /usr/local/lib/openclaw-render.mjs
COPY channel.mjs /usr/local/lib/openclaw-channel.mjs
COPY documents-plugin/ /usr/local/lib/openclaw-documents/
COPY --chmod=755 assistant.sh /usr/local/bin/openclaw-assistant
COPY assistant-plugin/ /usr/local/lib/openclaw-assistant/
RUN for p in documents assistant; do mkdir -p /usr/local/lib/openclaw-$p/node_modules \
  && ln -s /app /usr/local/lib/openclaw-$p/node_modules/openclaw; done
USER node
ENTRYPOINT ["tini", "-s", "--", "/usr/local/bin/openclaw-entrypoint"]
CMD ["node", "openclaw.mjs", "gateway"]
