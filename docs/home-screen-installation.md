# Add the Expense Tracker to Your Phone's Home Screen

You can add a shortcut to your own web app to your iPhone or Android home screen for quicker access.

## Before you start

- Set up and deploy the project with your Google account by following the [README](../README.md).
- Open the web app URL that you created in Apps Script. This repository does not provide a public or shared web app URL.
- Sign in with the same account that owns the deployment and ran the `setup` function.
- Internet access is required to use the version connected to Google Sheets.

Adding an icon creates a shortcut on that device. It does not install an app from the App Store or Play Store. This project does not currently have the manifest and service worker needed for offline support as a Progressive Web App.

## iPhone and iPad

1. Open your web app URL in **Safari**. If the link opened inside another app, use that app's share menu to open it in Safari.
2. Tap the **Share** button. In some Safari layouts, you may need to tap the page menu first and then choose **Share**.
3. Scroll down the list of options and tap **Add to Home Screen**. If you do not see this option, open **Edit Actions** at the bottom of the list and add it.
4. Change the icon name if you like. If **Open as Web App** appears, you can turn it on.
5. Tap **Add**.
6. Open the new icon. If Google sign-in appears, sign in with the account that owns the deployment.

The icon is added only to the iPhone or iPad where you completed these steps. Button locations and option names may vary slightly by iOS version and Safari layout.

## Android

1. Open your web app URL in **Chrome**.
2. Tap the three-dot menu.
3. If you see **Install app** or **Install and create shortcut**, choose it and follow the on-screen steps. If the menu instead shows **Add to Home screen** or **Create shortcut**, choose that option.
4. Open the new icon. If Google sign-in appears, sign in with the account that owns the deployment.

Menu names and options vary by Android and Chrome version. A shortcut is enough to open the app from your home screen. A native app installation is not required.

## Troubleshooting

- **A sign-in or access error appears.** Sign in with the same account that ran `setup` and owns the deployment. In the deployment settings, set **Execute as** to **Me** and **Who has access** to **Only myself**.
- **The icon opens an older version.** Deploy a new version from Apps Script, then close and reopen the shortcut while online.
- **The web app does not open offline.** Apps Script features require an internet connection. Adding a shortcut does not add offline support.
- **The option names differ.** Check the current [Apple Support guide](https://support.apple.com/guide/iphone/bookmark-a-website-in-safari-on-iphone-iph42ab2f3a7/ios) or [Google Chrome Help](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en).
