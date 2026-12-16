# SajiloWay app

The SajiloWay phone app (iPhone and Android), made with Expo. It reads everything from the website
(sajiloway.com, SajiloWay plugin 1.9.57 or newer): ads, categories, places, banners, the bottom bar,
the welcome screens, the announcement and notifications (SajiloWay → Website → App).

## Try it on your iPhone
Open **https://sajiloway-np.github.io/sajiloway-app/** in Safari → Share → Add to Home Screen.
It updates by itself about 3 minutes after every change saved here (GitHub → Actions → "Preview link").

## What is in it (release 1)
Welcome screens · home · all ads with search, category, place, sort and filters · ad page (photos, details,
call, WhatsApp, save, share, report) · saved ads · sign in / create account · English and नेपाली ·
bottom bar from the dashboard · notification settings.
Post an ad, chat, my ads and the map open the website for now; they move into the app in releases 2–4.

## Files
- `App.js` – screens, bottom bar, notification taps
- `src/state.js` – language, sign-in, saved ads, this phone's registration with the website
- `src/api.js` – talking to the website
- `src/screens/` – the screens
- `src/ui/` – buttons, cards, sheets, icons (SajiloWay style)
