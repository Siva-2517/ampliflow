# Ampliflow — Campaign Workflow Builder

A functional, production-style redesign of the **Ampliflow** visual LinkedIn outreach workflow builder, built with React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Zustand, Lucide icons, and Framer Motion.

## Key Capabilities

- **Visual Workflow Canvas (`@xyflow/react`)**: Pan, zoom, fit-to-view, mini-map, dot-grid background, animated edges, and distinct node silhouettes for **Triggers**, **LinkedIn Actions**, **Conditions/Branches**, and **Timing/Delays**.
- **Searchable Node Library**: Drag-and-drop or click `+` to insert blocks across `TRIGGERS`, `LINKEDIN ACTIONS`, `LOGIC`, and `TIMING`.
- **Prepopulated Sample Campaign**: Ships with the **SaaS Founder Outreach** branching sequence (Profile Visit -> 1d Delay -> Connection Request -> 2d Delay -> Connection Accepted? -> Yes/No follow-up branches).
- **Contextual Configuration Inspector**: Edit step metadata, LinkedIn invitation notes (live `300`-char counter + personalization token insertion + multi-prospect preview), message templates, delays, schedules, and conditional branches.
- **Validation & Launch Flow**: Live graph validation for missing triggers, disconnected nodes, empty required fields, character limits, and unlinked branches, culminating in a Launch Campaign modal.
- **Undo / Redo & Local Persistence**: Full `Ctrl+Z` / `Ctrl+Y` history stack and automatic `localStorage` persistence (`ampliflow_workflow_v2`) across page refreshes.
- **Journey Preview & Dry-Run Simulation**: Preview rendered outreach messages per prospect/branch and animate step-by-step execution via **Test Workflow**.
- **Responsive Layout**: Full desktop workbench with collapsible node library and slide-over inspector drawer on tablet/mobile viewports.

## Setup & Scripts

```bash
# Install dependencies
npm install

# Start development server (http://localhost:5173)
npm run dev

# Run strict TypeScript check
npm run typecheck

# Build for production
npm run build
```

## Project Structure

```text
src/
  components/
    layout/        # Left navigation rail, top header, secondary workspace views
    modals/        # Campaign journey preview & launch confirmation modal
    nodes/         # Custom React Flow node card & registry
    panels/        # Contextual inspector, node configuration forms, help guide
    sidebar/       # Searchable, collapsible node library
    ui/            # Icon helpers & toast notifications
    workflow/      # React Flow canvas, custom edges, bottom status bar
  data/            # Node catalog definitions & initial SaaS Founder Outreach graph
  hooks/           # Keyboard shortcuts (Undo, Redo, Duplicate, Escape)
  store/           # Zustand workflow store with undo/redo & localStorage sync
  types/           # Strict TypeScript domain models
  utils/           # Graph validation, duration estimation, personalization preview
```

> **Note:** This is a frontend prototype; campaign testing, previewing, and launching are simulated locally in the browser without connecting to live LinkedIn accounts.
