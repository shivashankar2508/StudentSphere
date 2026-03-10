# Students Table - React Frontend

This project implements a **frontend-only Students Table** using React and in-memory state.

## Features

- Student list table with columns:
  - Name
  - Email
  - Age
  - Actions (Edit/Delete)
- Add Student form with validation:
  - All fields mandatory
  - Email format validation
  - Positive integer age validation
- Edit Student:
  - Pre-filled form values
  - Same validations as Add
- Custom delete confirmation modal
- Simulated loading state
- Excel download:
  - Download filtered rows
  - Download full data
- Search and sort controls
- LocalStorage persistence
- Student summary stats

## Tech Stack

- React (Vite)
- `xlsx` for Excel export

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deployment (Vercel / Netlify)

Use the project root settings:

- Build command: `npm run build`
- Publish directory: `dist`

After deploy, submit:

- GitHub repository link
- Live hosted frontend link

## Optional Bonus Backend

Not implemented in this repo (frontend-only assignment scope completed).
