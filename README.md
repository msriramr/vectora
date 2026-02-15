# Vectora - Academic Optimizer

A modern, minimal web app for parent-managed multi-student academic strategy planning.

## Stack
- Next.js (App Router) + React + TypeScript
- Tailwind CSS + shadcn-style UI components
- PostgreSQL + Prisma
- API routes for simulation and PDF export

## Modules
1. Student Profile
2. Academics Planner (course levels, configurable GPA rules, Rigor Index)
3. Extracurriculars (signal strength)
4. Testing (PSAT/SAT/ACT and prep)
5. Targets (safety/target/reach, optional ranges)
6. Simulator (scenario variants, uncertainty bands, top drivers, top actions)

## Key behaviors
- Parent account with multiple students
- Autosave across form sections
- Versioned academic plans and scenarios
- Explainable weighted rubric scoring (no ML)
- PDF report export from simulation results

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Set environment variables:
   ```bash
   cp .env.example .env
   ```
3. Generate Prisma client and run migration:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```
4. Start dev server:
   ```bash
   npm run dev
   ```

## Performance target
Simulation is implemented with low-overhead deterministic calculations and is designed to stay below 2 seconds for ~10 schools x 3 scenarios in normal local conditions.
