#!/usr/bin/env python3
"""Takes outgoing mail from Stalwart and hands it to Amazon SES.

SES has no SMTP address in Cape Town, only its web API. This uses the server's own AWS role, so no key is stored.
The answer from SES goes straight back to Stalwart, whose queue does the retrying. Nothing is kept here.
"""
import asyncio
import logging
import os

import boto3
from aiosmtpd.smtp import SMTP
from botocore.config import Config
from botocore.exceptions import ClientError

STALWART = os.environ.get("RELAY_CLIENT", "172.30.0.10")
LISTEN = os.environ.get("RELAY_LISTEN", "172.30.0.1")
MAX_RECIPIENTS = 50  # SES limit for one message
MAX_BYTES = 39 * 1024 * 1024
# Anything else (throttling, permissions, outages) is worth trying again later.
PERMANENT = {"MessageRejected", "BadRequestException", "ValidationException"}

log = logging.getLogger("ses-relay")


def client():
    # One attempt only: a retry after a timeout could send the same message twice.
    return boto3.client("sesv2", config=Config(connect_timeout=10, read_timeout=60, retries={"total_max_attempts": 1}))


class Handler:
    def __init__(self, ses):
        self.ses = ses

    async def handle_EHLO(self, server, session, envelope, hostname, responses):
        if session.peer[0] != STALWART:
            return ["550 Not for you"]
        session.host_name = hostname
        return responses

    async def handle_HELO(self, server, session, envelope, hostname):
        return "502 Use EHLO"

    async def handle_RCPT(self, server, session, envelope, address, options):
        if session.peer[0] != STALWART:
            return "550 Not for you"
        if len(envelope.rcpt_tos) >= MAX_RECIPIENTS:
            return "452 4.5.3 Too many recipients"
        envelope.rcpt_tos.append(address)
        return "250 OK"

    async def handle_DATA(self, server, session, envelope):
        try:
            r = await asyncio.to_thread(
                self.ses.send_email,
                Destination={"ToAddresses": envelope.rcpt_tos},
                Content={"Raw": {"Data": envelope.original_content}},
            )
        except ClientError as e:
            code = e.response["Error"]["Code"]
            text = " ".join(e.response["Error"]["Message"].split())[:300]
            log.warning("SES refused: %s %s", code, text)
            return f"{'554 5.6.0' if code in PERMANENT else '451 4.3.0'} Amazon SES: {code} {text}"
        except Exception as e:
            log.warning("SES not reached: %s", type(e).__name__)
            return "451 4.4.1 Amazon SES not reached"
        log.info("sent %s", r["MessageId"])
        return f"250 2.0.0 Accepted by Amazon SES {r['MessageId']}"


async def main():
    handler = Handler(client())
    server = await asyncio.get_running_loop().create_server(
        lambda: SMTP(handler, data_size_limit=MAX_BYTES, hostname="ses-relay", enable_SMTPUTF8=True, timeout=120),
        LISTEN, 2525)
    log.info("listening")
    await server.serve_forever()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    asyncio.run(main())
