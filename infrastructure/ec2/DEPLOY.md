# Deploying OpenShelf (Phase 1 & 2) on AWS EC2 + Custom Domain

## 1. EC2 Instance & DNS Setup
- **Recommended Instance:** Ubuntu 24.04 LTS on `t3.medium` (4 GB RAM) or larger, with at least 30 GB gp3 EBS volume.
- **Security Group (Inbound Rules):**
  - `22` (SSH) from your IP
  - `80` (HTTP) from `0.0.0.0/0` (for Let's Encrypt ACME & HTTP->HTTPS redirect)
  - `443` (HTTPS) from `0.0.0.0/0`
- **DNS:** Create an `A` record for `openshelf.example.com` pointing to your EC2 Public IPv4 address.

## 2. Install Docker on EC2
```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2
sudo usermod -aG docker $USER
newgrp docker
```

## 3. Configure Environment & Launch
```bash
git clone <your-repo-url> openshelf && cd openshelf
cp .env.example .env
# Edit .env with your domain, strong POSTGRES_PASSWORD, and 256-bit APP_JWT_SECRET
nano .env

cd infrastructure/docker
docker compose --env-file ../../.env up -d --build
```

## 4. Verify
- Check containers: `docker compose ps`
- Check backend health: `curl http://127.0.0.1:8080/actuator/health`
- Visit `https://openshelf.example.com` — Caddy will automatically issue a Let's Encrypt TLS certificate.

## 5. Using Nginx Instead of Caddy (Optional)
If you prefer host-level Nginx + Certbot:
1. Stop/remove the `caddy` service from `docker-compose.yml` (`frontend` is already bound to `127.0.0.1:3000` and `backend` to `127.0.0.1:8080`).
2. Copy `infrastructure/nginx/openshelf.conf` to `/etc/nginx/sites-available/openshelf.conf`, replace `openshelf.example.com` with your domain, enable it, and run `sudo certbot --nginx -d yourdomain.com`.
