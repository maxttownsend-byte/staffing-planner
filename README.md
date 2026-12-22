# Staffing Planner

A forward labour planner for an engineering contractor's installation teams. Project managers book engineers onto jobs by clicking cells on a projects × days grid. The same shared plan is visible to the North and South teams, and visits already scheduled in the company's job management system (Protean) flow in automatically next to the manual plan.

Built as a **Power Apps code app** (React + TypeScript) on SharePoint lists, fed by a Power Automate sync and reported in Power BI.

> **Anonymised portfolio copy.** I built this for a UK medical gas engineering contractor. The SharePoint tenant, job numbers and all IDs have been replaced, and the screenshots use invented engineers, jobs and bookings (`npm run demo`). No company data is included.

![Staffing schedule](docs/screenshots/sp_top.png)

## The problem

Labour was planned in a spreadsheet per region, plus an abandoned MS Project file. Engineers were promised to hospitals weeks ahead, but nothing tied that plan to what was actually booked in the job system. Visits sometimes weren't accepted or logged, two jobs landed on one engineer on the same day, and North and South couldn't see each other's people.

## What it does

- **One grid, two views.** Projects × days shows the crew count per day, and engineers × days shows which job each person is on, colour-coded by job. The window runs from 2 to 12 weeks.
- **Book in a click.** Select a cell or a date range, pick the engineers, and save. Ranges, splitting a booking and restoring it are all supported.
- **Clash review.** Two or more different jobs on one engineer's day are flagged, and can be acknowledged deliberately or fixed.
- **Project day marks.** Days are marked Preliminary, Confirmed or Key date, with a "needs people" warning when a key day has no crew.
- **Manual plan and Protean side by side.** Imported visits appear automatically. The planner only ever creates or changes *manual* bookings and never edits imported ones. "Planned, not in Protean" lists promises that still need entering in the job system.
- **Unlinked visits.** Protean visits for jobs that aren't on the project register are shown separately, so nothing slips through.
- **Export** of the current view to CSV.
- **Refreshes** every 10 minutes and whenever you return to the tab, so everyone sees each other's bookings.

![Engineers × days](docs/screenshots/sp_engineers.png)

## How it's built

```
Job system (Protean, SQL) ─► Power BI semantic model
                                   │  Power Automate (scheduled): query the dataset,
                                   ▼  upsert visits as Source = "Protean"
SharePoint lists:  Projects · Engineers · Bookings · Project Days
        ▲                                   │
        │ manual bookings (Source = "Manual")│
Staffing Planner (Power Apps code app)       └──► Power BI report (hours, capacity, North vs South)
```

- **SharePoint is the single source of truth.** You plan once in the app, and the Power BI report reads the same lists, so there's no second spreadsheet.
- **Write safety.** Every booking is re-read before it's changed or removed. A row that was imported or edited by someone else since the screen loaded is never overwritten, and saves are confirmed by reading them back.
- **Tested logic.** There are 45 unit tests (`bun test`, all passing) for booking, splitting, clash handling, import protection, project colours and the forward register.
- **Demo mode.** `mock/` swaps the Power Platform SDK for fictional data so the planner can be run without a tenant.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix), TanStack Query & Table, SheetJS (export), and `@microsoft/managed-apps` for the Power Platform connectors, with Power Automate and Power BI around it.

## My role

I owned the planning process end to end. I designed the SharePoint data model and the Protean sync (Power Automate querying a Power BI dataset, because there was no direct SQL access), built the Power BI report, and modelled the booking experience on the North team's click-a-cell spreadsheet. I then built and iterated the app with an AI app builder (Copilot in Power Apps), testing it against live data.

## Running it

```bash
npm install
npm run demo     # fictional sample data
bun test         # unit tests
```

`npm run dev` uses the real Power Platform connectors, which only work inside a Power Apps environment.
