# ✈️ Real-Time Flight Tracker

A real-time flight tracking application built with Next.js, React, and Tailwind CSS. 

## 🚀 Getting Started

1. Clone the repository
2. Run `npm install`
3. Create a `.env.local` file and add your Flightradar24 API key: `FR24_API_TOKEN=your_key_here`
4. Run `npm run dev` to start the server at `http://localhost:3000`

## ⚠️ Known Issues

* **API Data Mapping:** The backend occasionally struggles to perfectly map scheduled flight summaries alongside live active telemetry using the Flightradar24 SDK. This sometimes causes `NaN` values for altitude/speed or missing airline names if the API fallback isn't perfectly matched.
* **Safari Crash:** Aggressive tracking protection in Safari (and iOS) blocks the `<AdBanner />` component. Because it isn't wrapped in an Error Boundary, this causes a React hydration error and white-screens the application. (The banner is temporarily commented out).
* **Next-Day Scheduling:** Searching for routes where the daily flight hasn't departed yet sometimes returns `0` results because the live telemetry fallback strictly searches current airborne flights.

## 🤝 Help We Need

We are actively looking for open-source contributors to help us solve the following challenges:

1. **Backend / API Routing:** Improve the `src/app/api/flight/route.ts` logic to gracefully merge rich scheduled flight data with active live telemetry, ensuring high accuracy across all edge cases.
2. **React Error Boundaries:** Implement a React Error Boundary around the `AdBanner` component so that ad-blockers do not crash the entire page UI, allowing us to safely re-enable it.
3. **Data Formatting:** Upgrade the UI to format departure and arrival times using the local timezones of the origin and destination airports (currently defaulting to UTC or the user's browser time).

If you are experienced with Next.js API routes, React, or complex API data mapping, check out our Issues tab and submit a PR!

## ©️ License & Commercial Use

**All rights reserved for Ohmstek LLC.**

This project's source code is publicly available for personal review and community contributions to help solve the outlined known issues. 

**However, commercial use, distribution, or deployment of this software is strictly prohibited without explicit written permission.** If you wish to use this software for commercial purposes, you must obtain a commercial license from Ohmstek LLC. 

By contributing to this repository, you agree to assign the rights of your contributions to Ohmstek LLC.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
