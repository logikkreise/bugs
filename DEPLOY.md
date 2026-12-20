# Deploying Bug History on Ubuntu + nginx

## Is it safe for my server?

Yes, as long as you serve it as plain static files, which is all it needs.

- **Nothing runs on the server.** nginx only hands out 6 small files (about 40 KB). There is no backend, no database, no PHP, no Node process. The player's code is executed in the *visitor's* browser, inside a Web Worker, and never reaches your machine.
- **It can't be used to attack your box through the game.** The only way in would be a bug in nginx itself or in another service on the machine, and that risk exists with or without this site. Keep Ubuntu updated and it stays small.
- **It won't crash the system.** Static files are about the lightest thing nginx can do. The config below also rate-limits each visitor, so one person hammering the page can't eat your bandwidth.
- **Visitors are protected too.** The Content-Security-Policy blocks all network requests from the page and from the code runner, so a "solution" someone copies from the internet can't send data anywhere.

## 1. Copy the files

On your laptop, from this folder:

```sh
scp dist/bug-history-web.tar.gz you@your-server:/tmp/
```

On the server:

```sh
sudo mkdir -p /var/www/bug-history
sudo tar -xzf /tmp/bug-history-web.tar.gz -C /var/www/bug-history
sudo chown -R root:root /var/www/bug-history
sudo find /var/www/bug-history -type d -exec chmod 755 {} +
sudo find /var/www/bug-history -type f -exec chmod 644 {} +
```

The files are owned by root and read-only for nginx (`www-data`), so even a compromised nginx worker can't change them.

## 2. nginx config

Copy the two files from `deploy/`:

```sh
sudo cp deploy/bug-history-headers.conf /etc/nginx/snippets/
sudo cp deploy/bug-history.nginx.conf /etc/nginx/sites-available/bug-history
sudo nano /etc/nginx/sites-available/bug-history     # set server_name to your domain
sudo ln -s /etc/nginx/sites-available/bug-history /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

What the config does:

- serves only GET and HEAD, no directory listings, no hidden files (`.git`, `.env`)
- limits each IP to 20 requests per second (burst 40)
- sends a strict CSP: no inline scripts, no eval on the page, no network requests (`connect-src 'none'`)
- gives the code runner (`runner-worker.js`) its own CSP that allows eval (needed to run the player's code) but still blocks all network access
- adds `nosniff`, `DENY` framing, `no-referrer`, a locked-down Permissions-Policy and same-origin isolation headers

## 3. HTTPS

```sh
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d bugs.logikkreise.de
```

Certbot adds the certificate and a redirect from HTTP to HTTPS, and renews automatically. Once HTTPS works, uncomment the `Strict-Transport-Security` line in `/etc/nginx/snippets/bug-history-headers.conf` and reload nginx.

Check the result at https://securityheaders.com or https://observatory.mozilla.org.

## 4. Basic server hygiene (if not done already)

```sh
sudo apt install unattended-upgrades && sudo dpkg-reconfigure -plow unattended-upgrades
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

Use SSH keys rather than passwords for logins.

## Updating

The server pulls from https://github.com/logikkreise/bugs as the `bugdeploy` user (no sudo, read-only deploy key) and copies `web/` into the web root:

```sh
sudo -iu bugdeploy /home/bugdeploy/deploy.sh
```

`~/deploy.sh`:

```sh
#!/bin/sh
set -eu
cd "$HOME/bug-history"
git pull --ff-only -q
rsync -a --delete "$HOME/bug-history/web/" /var/www/bug-history/
echo "deployed $(git rev-parse --short HEAD)"
```

Without Git, repeat step 1 with a new `bug-history-web.tar.gz`. No restart is needed. Players keep their progress, which lives only in their own browser (localStorage).

## Tested

This config was checked with `nginx -t` on nginx 1.24 (Ubuntu) and the full game was played through in Chrome behind it: all headers present, POST returns 405, `/.git/` returns 403, and the runner works under the strict CSP.
