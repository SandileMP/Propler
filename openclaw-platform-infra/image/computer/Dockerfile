# The personal assistant's own computer: shell, files and browser. It holds no secrets.
FROM public.ecr.aws/debian/debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential ca-certificates chromium curl file fonts-dejavu fonts-liberation fonts-noto-color-emoji \
    git imagemagick jq nodejs npm openssh-server pandoc pipx poppler-utils procps python3 python3-bs4 \
    python3-docx python3-openpyxl python3-pip python3-pypdf python3-requests python3-venv \
    python3-websocket qpdf ripgrep tesseract-ocr tini tzdata unzip zip \
  && rm -rf /var/lib/apt/lists/* /etc/ssh/ssh_host_* \
  && useradd -m -u 2000 -s /bin/bash bot && usermod -p '*' bot
COPY sshd_config /etc/ssh/sshd_config
COPY --chmod=755 start make-document browser-upload /usr/local/bin/
ENV TZ=Africa/Johannesburg
ENTRYPOINT ["tini", "--", "/usr/local/bin/start"]
