# Follow the Sun

Site for **Follow the Sun**, a 24-hour global livestream celebrating women in tech,
April 16–17, 2027. Live at [followthesunsummit.com](https://followthesunsummit.com).

## Structure

```
index.html                 the site (Pa'lais design system), vanilla HTML/CSS/JS, EN / PT / ES
styles.css, tokens.css     styles; tokens.css holds every color, radius, shadow and font
script.js                  form, language switcher, timezone picker, countdown
motion.js                  scroll reveals, smoothed parallax, pointer effects (skipped with reduced motion)
sun.js                     the glitter sun canvas in the hero
i18n.js                    EN / PT / ES copy
assets/                    images (organizer photos in assets/organizers/)
customHttp.yml             AWS Amplify Hosting headers (security + cache)
infra/form-backend/        Terraform for the signup form: API Gateway, Lambda, DynamoDB, SES
.claude/skills/palais-design-system/   the design-system skill the site follows
```

## Run locally

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

Language: selector in the header, or `?lang=en`, `?lang=pt`, `?lang=es`.

## Editing copy

All visible text lives in the `I18N` object in `i18n.js`, one block per
language (`en`, `pt`, `es`). Change all three together. House rules for copy: no em dashes;
en dashes only in number ranges (dates, times).

## Deploy

Hosted on AWS Amplify Hosting. No build step: the repo root is the site.
Headers come from `customHttp.yml` (it overrides headers typed in the Amplify console).

## Signup form

The form posts JSON to the endpoint in `<form id="interest-form" action="...">`.
The backend saves the signup and emails the person a confirmation with a copy of their answers;
no email app is involved. Backend setup: [infra/form-backend/README.md](infra/form-backend/README.md).
