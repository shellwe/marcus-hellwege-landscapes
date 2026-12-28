# Putting the site online

One DigitalOcean droplet runs two containers: `web` (Caddy, which serves the site and gets HTTPS certificates by itself) and `api`. Everything that must survive a rebuild is outside the repo:

```
/opt/landscaper/repo/                  this repository
/opt/landscaper/config/.env            passwords and settings
/opt/landscaper/config/sixlabors.lic   ImageSharp licence, needed to build
/opt/landscaper/data/app.db            database
/opt/landscaper/backups/               daily database copies, kept 30 days
```

## Before you start

1. **Domain.** Register it at Cloudflare.
2. **Photo address.** In Cloudflare, open the R2 bucket → Settings → Custom Domains and add `photos.yourdomain`. Do this first: the address is saved with every photo, so photos uploaded before a change keep the old one. A separate bucket for the live site is safest, so local testing can never delete live photos.
3. **Turnstile.** Add the domain to the widget's list of hostnames.
4. **Email.** Create a [Resend](https://resend.com) account, add the domain there and let it create the DNS records in Cloudflare. Once the domain shows as verified, create an API key with **Sending access**. Gmail can't do the sending, because DigitalOcean blocks its mail ports.

## Create the server

1. Make sure your computer has an SSH key: `ls ~/.ssh/id_ed25519.pub`. If not, run `ssh-keygen -t ed25519`.
2. In DigitalOcean create a droplet: latest Ubuntu LTS, Basic, 1 GB. Under Authentication choose **SSH Key** and paste the contents of that `.pub` file.
3. In Cloudflare DNS add two `A` records pointing at the droplet's IP address, `@` and `www`. Set both to **DNS only** (grey cloud), so Caddy can get its own certificates and the login limit sees real visitor addresses.

## First deploy

On the server (`ssh root@DROPLET_IP`):

```bash
git clone https://github.com/YOUR_ACCOUNT/marcus-hellwege-landscapes.git /opt/landscaper/repo
/opt/landscaper/repo/deploy/setup-server.sh
cp /opt/landscaper/repo/.env.example /opt/landscaper/config/.env
chmod 600 /opt/landscaper/config/.env
```

From your computer, copy the licence:

```bash
scp backend/Landscaper.Api/sixlabors.lic root@DROPLET_IP:/opt/landscaper/config/
```

Back on the server, generate the two login values, then fill in `nano /opt/landscaper/config/.env`:

```bash
docker run --rm -it caddy:2-alpine caddy hash-password   # Admin__PasswordHash
openssl rand -base64 48                                  # Jwt__SigningKey
```

Start it:

```bash
/opt/landscaper/repo/deploy/deploy.sh
```

The live site starts with an empty database. Sign in at `/login`, fill in **Site details**, then add categories and photos.

## Check it works

- The site opens at `https://yourdomain`, and `www` redirects to it.
- Upload a photo and see it on the site.
- Send yourself a message with the contact form. The email should arrive within a minute.
- `sudo /opt/landscaper/repo/deploy/backup.sh` saves a copy.

## Updating

```bash
cd /opt/landscaper/repo && git pull && ./deploy/deploy.sh
```

This backs up the database first and applies any database changes on startup.

## When something is wrong

```bash
cd /opt/landscaper/repo
docker compose --env-file ../config/.env logs --tail 100 api   # or web
```

To restore a backup:

```bash
cd /opt/landscaper/repo
docker compose --env-file ../config/.env stop api
rm -f ../data/app.db-wal ../data/app.db-shm
cp ../backups/app-YYYY-MM-DD.db ../data/app.db && chown 1654:1654 ../data/app.db
docker compose --env-file ../config/.env start api
```

Backups are on the same server as the site, so also download one now and then, or turn on DigitalOcean's droplet backups.
