#!/usr/bin/env bash
# One-time server setup for Ubuntu 22.04/24.04 (Oracle Cloud Always Free or AWS EC2).
# Usage: bash deploy/setup-ubuntu.sh
set -euo pipefail

echo "==> Installing Docker Engine + Compose plugin (official script)"
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "==> Adding 2 GB swap (small VMs run out of memory while building)"
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> Opening ports 80 and 443 in the OS firewall"
if command -v ufw >/dev/null 2>&1 && sudo ufw status | grep -q "Status: active"; then
  sudo ufw allow 80/tcp
  sudo ufw allow 443/tcp
fi
# Oracle Cloud Ubuntu images ship with iptables rules that block everything except SSH.
if sudo iptables -L INPUT -n | grep -q "REJECT"; then
  for port in 80 443; do
    sudo iptables -C INPUT -p tcp --dport "$port" -m state --state NEW -j ACCEPT 2>/dev/null ||
      sudo iptables -I INPUT 1 -p tcp --dport "$port" -m state --state NEW -j ACCEPT
  done
  echo iptables-persistent iptables-persistent/autosave_v4 boolean true | sudo debconf-set-selections
  echo iptables-persistent iptables-persistent/autosave_v6 boolean true | sudo debconf-set-selections
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent >/dev/null 2>&1 || true
  sudo netfilter-persistent save || true
fi

echo
echo "Done. Log out and back in (so the docker group applies), then:"
echo "  cp .env.example .env && nano .env"
echo "  docker compose up -d --build"
