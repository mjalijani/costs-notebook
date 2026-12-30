# Persian Expense Notebook

A personal, right-to-left expense tracker built with Google Apps Script and Google Sheets. It supports Jalali dates, monthly spending summaries, editable categories, a personal lending ledger, and Google Drive backups.

The interface supports Persian and English, uses Iranian tomans, and is designed for a single owner. Deploy it without a separate server.

![Expense entry screen with synthetic sample data](docs/screenshots/entry.jpg)

## Features

- Switch between Persian RTL and English LTR. The selected language is saved in the browser
- Follow the device color scheme in Auto mode or cycle through Auto, Light, and Dark. Manual choices are remembered in Apps Script user properties or browser storage in the local demo, with an animated circular reveal that respects reduced-motion settings
- Create, edit, and delete expenses with a Jalali date picker, manual date entry, and Tehran time-zone handling
- View spending for the current Jalali month through the current day
- Display amounts with comma-separated groups, for example `1,256,000`
- Review daily, weekly, monthly, and custom-range reports with charts and CSV export
- Add, rename, and reorder categories. Renaming a category also updates existing expenses
- Track money owed to or by other people, including due dates and repayments
- Create independent Google Sheets snapshots of expenses, categories, metadata, and the lending ledger when present
- Use a mobile-friendly, horizontally scrollable tab bar
- Keep consistent B Yekan typography throughout the interface

## Screenshots

All screenshots below use synthetic sample data. They do not contain real financial records.

| Reports and transactions | Category management |
| --- | --- |
| ![Reports and transactions](docs/screenshots/report.jpg) | ![Category management](docs/screenshots/categories.jpg) |

<p align="center">
  <img src="docs/screenshots/mobile.jpg" alt="Mobile layout with horizontally scrollable tabs" width="300">
</p>

## Deploy to Google Apps Script

1. Create a new project in [Google Apps Script](https://script.google.com/home).
2. Replace the contents of the default script file with `Code.gs`. Add an HTML file named `Index` and paste in the contents of `Index.html`.
3. In the project settings, enable the option to show the `appsscript.json` manifest file. Replace its contents with the manifest from this repository.
4. Run `setup` once from the Apps Script editor. Review and grant the requested Google permissions. The setup creates a new spreadsheet in your Drive and stores its ID and your owner email in Script Properties.
5. Select **Deploy → New deployment → Web app** and use these settings:
   - **Execute as:** Me
   - **Who has access:** Only myself
6. Open the URL provided by your deployment. After making code changes, publish a new version from **Deploy → Manage deployments → Edit → New version**.

The project is configured for owner-only use. Keep the web app restricted to your account. The source does not include an account email, spreadsheet ID, deployment ID, or OAuth token.

### Optional deployment with clasp

`.clasp.example.json` is a template. Copy it to `.clasp.json` and enter the ID of your own Apps Script project. The real configuration and local authentication files are excluded by `.gitignore`. `.claspignore` limits files synchronized to Apps Script to the application source and manifest.

## Local preview

Python can serve the client-side demo without additional dependencies:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8000/Index.html](http://127.0.0.1:8000/Index.html). In this preview, expenses and categories are stored in that browser's `localStorage`. Lending and Google Drive backup features require an Apps Script deployment. Use synthetic data for the local demo.

## Additional guides

- [Add the app to an iPhone or Android home screen](docs/home-screen-installation.md)
- [Copy-ready AI implementation prompt](docs/ai-implementation-prompt.md)

## Tests and checks

The test suite uses Node.js built-in modules and does not require installing packages. Node.js 20 or later is recommended.

```bash
node --test tests/core.test.cjs
node tools/check-public.cjs
```

The tests cover source parsing, Jalali date conversion, month lengths, and leap years, grouped number formatting, transaction validation, formula-injection protection, owner access checks, and lending amount validation. The public-source check scans application files for common account identifiers, credentials, and private data artifacts.

## Contributing

Have a suggestion or an idea for making the app better? Please open a pull request. Contributions of all sizes are welcome, and I’m glad to have you involved. Make yourself at home and feel free to treat this as your project too.

## Repository layout

| Path | Purpose |
| --- | --- |
| `Code.gs` | Apps Script storage, access checks, categories, lending, and backups |
| `Index.html` | User interface, Jalali calendar, reports, and local demo mode |
| `appsscript.json` | Apps Script runtime, time zone, and OAuth scopes |
| `docs/` | Mobile home-screen guide, AI implementation prompt, and screenshots using synthetic sample data |
| `tests/` | Dependency-free automated tests |
| `tools/check-public.cjs` | Public-source privacy check |

Each backup is a separate Google spreadsheet with `Transactions`, `Categories`, and `Metadata` sheets. If the lending ledger exists, it is copied to a `Loans` sheet as well. Automatic restore from a backup is not currently implemented.

## Privacy and security

This repository does not contain Google account configuration, deployment identifiers, private spreadsheet IDs, access tokens, personal transaction records, or one-time migration code. `.gitignore` excludes local credentials, environment files, and common data exports.

Deploy the app to your own Apps Script project and keep access set to **Only myself**. The `setup` function creates the data spreadsheet in the Google Drive of the account that runs it. Review the OAuth scopes in `appsscript.json` before deployment.

## License

Application code is available under the [MIT License](LICENSE). Third-party asset attribution and licensing notes are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The MIT license for the application does not grant rights to third-party assets.
