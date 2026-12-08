# Capsule Course

Static page where a student rates their strength (1-5) in every Physics, Chemistry and Mathematics chapter. Submissions go to a Google Sheet via a Google Apps Script web app.

- Plain HTML/CSS/JS, no build step, runs on GitHub Pages.
- Local preview: `python -m http.server 8765` then open http://localhost:8765
- Sheet setup: see `apps-script.gs`; paste the deployed web-app URL into `config.js`.
