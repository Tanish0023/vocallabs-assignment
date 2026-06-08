# Outreach Pipeline CLI

A command-line application that automates the entire outreach pipeline — from finding similar companies to sending personalized emails.

## Pipeline

```
Seed Domain → Ocean.io → Similar Companies → Prospeo → Decision Makers → Eazyreach → Verified Emails → Static Email → Safety Check → MailHog/Brevo → Done
```

## Setup

```bash
npm install
```

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

### MailHog (Development)

Start MailHog for local email testing:

```bash
# Install MailHog
go install github.com/mailhog/MailHog@latest

# Or via Docker
docker run -d -p 1025:1025 -p 8025:8025 mailhog/mailhog
```

MailHog UI: [http://localhost:8025](http://localhost:8025)

## Usage

```bash
npm start stripe.com
```

or

```bash
npm run dev stripe.com
```

## Environment Variables

| Variable | Description |
|---|---|
| `OCEAN_API_TOKEN` | Ocean.io API token |
| `PROSPEO_API_KEY` | Prospeo API key |
| `EAZYREACH_CLIENT_ID` | Eazyreach client ID |
| `EAZYREACH_CLIENT_SECRET` | Eazyreach client secret |
| `EAZYREACH_API_KEY` | Eazyreach API key |
| `BREVO_SMTP_KEY` | Brevo SMTP password |
| `BREVO_API_KEY` | Brevo API key (used as SMTP login) |
| `NODE_ENV` | `development` (MailHog) or `production` (Brevo) |

## Project Structure

```
src/
  main.ts              # Entry point
  services/
    ocean.ts           # Ocean.io - find similar companies
    prospeo.ts         # Prospeo - find decision makers
    eazyreach.ts       # Eazyreach - resolve verified emails
    email.ts           # Nodemailer - generate static emails & send via MailHog/Brevo
    pipeline.ts        # Pipeline orchestrator
```