# AI Implementation Prompt

Give the following text to an AI coding tool and grant it access to the project folder or repository. Do not include Google sign-in details, real spreadsheet data, private deployment URLs, or tokens in the prompt.

```text
Act as a senior software engineer. First inspect the project files, then implement a secure, well-built personal expense tracking web app that meets the requirements below. If a project already exists, preserve its working features and current structure unless a change is needed to meet these requirements. Do not stop at writing code. Make the code changes, run the available checks, and report what you changed and which steps still require manual configuration.

## Product and technology

- Build a single-owner personal expense tracker with Google Apps Script V8, Google Sheets, and a responsive HTML, CSS, and JavaScript interface.
- The user interface must be in Persian and right-to-left. Display dates in the Jalali calendar and perform date and time calculations using the Asia/Tehran time zone.
- Use Google Sheets for server-side storage. Do not add a new build tool or dependency unless the project actually needs it.
- Make the layout work well on mobile phones, tablets, and desktop computers.

## Expenses and reports

- Let the owner create, edit, and delete expenses. Each record must have an amount, category, Jalali date, optional description, and stable ID.
- Store dates on the server in Gregorian ISO format and display them as Jalali dates in the interface. Accept Persian, Arabic, and Latin digits when entering dates. Reject invalid dates without silently converting them to a different date.
- At the top of the home page, show the total expenses for the current Jalali month, from the start of the month through today. Use the exact Persian label “مجموع هزینه‌های ماه جاری”. Do not add a date range or decorative slogan beneath it, and do not place the toman symbol in the upper-left corner.
- Format all amounts with Latin-digit thousands separators, such as `1,256,000`. Use the same format in summaries, reports, and forms.
- Provide daily, weekly, monthly, and custom date-range reports with charts and CSV export.
- Place success and error messages below the button or control that triggered the operation. After a successful save, edit, or delete, close the relevant dialog and refresh the view.

## Categories and navigation

- Create a separate tab for category management so the owner can add categories, rename them, and move them up or down in the order.
- When a category is renamed, update previous expenses in that category to use the new name. Reject invalid or duplicate names.
- Keep navigation tabs on one line. On narrow screens, allow horizontal scrolling and prevent tab labels from wrapping.
- Apply the B Yekan font already present in the project consistently to all interface text, including newly added components. Preserve attribution and license notices for bundled assets, and do not make unsupported claims about font rights.

## Loans, debts, and backups

- Create a separate ledger for money owed to or by people. Track the original amount, date, optional due date, description, repayments, and remaining balance.
- Create a separate backup tab that makes an independent Google Sheet backup of transactions, categories, and metadata. Copy the loans and debts sheet too, if one exists.
- Claim support only for features that have actually been implemented and tested. Do not claim automatic restoration from a backup unless you implement and test it.

## Security and privacy

- Make the app available only to its owner. Create a setup flow that creates or identifies the owner's spreadsheet and stores the owner's email and spreadsheet ID in Apps Script Properties.
- Check owner authorization in every server-side function. Validate all write inputs on the server and prevent spreadsheet formulas from being unintentionally executed from text input.
- Do not hard-code or directly include anyone's Google email, account ID, spreadsheet ID, deployment ID, OAuth token, password, or private data in the source code.
- Keep credentials, deployment-specific files, generated outputs, backups, and local data out of version control. Add a `.gitignore` and a sample configuration without real credentials if needed.
- Do not deploy the app, access a real Google account, push to a remote repository, or publish private data. Leave deployment and account-specific configuration to the owner.

## Quality and deliverables

- Design a clear, consistent, accessible interface. User-visible text must be in Persian unless the project defines a different language requirement.
- Add or update tests for Jalali dates, month boundaries, amount formatting, server-side validation, owner authorization, and important app behavior.
- Review the repository for secrets and personal data. Use only synthetic data for previews and screenshots.
- Run the existing test suite and privacy checks, and fix errors introduced by your changes.
- Update the README with setup, deployment, testing, and privacy instructions. Keep detailed guides in separate files and link to them from the README.
- At the end, summarize the files and features changed, the exact tests and checks run, remaining limitations, and any manual steps the owner must complete for deployment.
```
