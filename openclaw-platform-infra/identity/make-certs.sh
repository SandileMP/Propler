#!/usr/bin/env bash
# Run on your own machine. Creates a private CA (once) and two 90-day client certificates.
# Re-run to renew the client certificates. Keep ca.key offline; never upload or commit it.
set -euo pipefail
umask 077
dir="${1:-$HOME/.openclaw-pki}"
mkdir -p "$dir" && cd "$dir"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Refusing to write keys inside a git repository: $dir" >&2
  exit 1
fi

if [ ! -f ca.key ]; then
  echo "Choose a passphrase for the CA key."
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -aes256 -out ca.key
  openssl req -x509 -new -key ca.key -sha256 -days 1095 -subj "/O=Propler/CN=openclaw-operator-ca" \
    -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" -out ca.pem
fi

printf 'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=clientAuth\n' > leaf.ext
for role in readonly admin; do
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$role.key"
  openssl req -new -key "$role.key" -subj "/O=Propler/CN=openclaw-$role" -out "$role.csr"
  openssl x509 -req -in "$role.csr" -CA ca.pem -CAkey ca.key -CAcreateserial \
    -sha256 -days 90 -extfile leaf.ext -out "$role.pem"
  rm "$role.csr"
done
rm leaf.ext
echo "Done. Give Terraform only this public file: $dir/ca.pem"
